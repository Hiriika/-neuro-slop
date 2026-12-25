using System;
using System.IO;
using System.Text;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading;
using System.Linq;
using System.Collections.Generic;
using System.Text.RegularExpressions;

// A small LAN matchmaker for Windows. No static file server, forwarding,
// remote commands, accounts or system telemetry for remote clients.
sealed class Peer {
 public readonly TcpClient client;
 readonly NetworkStream stream;
 public bool Closed {get;private set;}
 public bool ready;
 public string profile,name;
 public int input;
 
 public Room room;
 readonly Queue<byte[]> queue=new Queue<byte[]>();
 bool sending;
 public Peer(TcpClient c){client=c;stream=c.GetStream();c.NoDelay=true;c.SendTimeout=3000;c.ReceiveTimeout=10000;}
 void Flush(){
  try{while(true){
   byte[] b;
   lock(queue){if(queue.Count==0){sending=false;return;}b=queue.Dequeue();}
   stream.Write(b,0,b.Length);
  }}catch{client.Close();}
 }
 public void Send(string msg,int opcode=1){
  if(Closed)return;
  byte[] body=Encoding.UTF8.GetBytes(msg);
  int n=body.Length,k=n<126?2:4;
  byte[] b=new byte[n+k];b[0]=(byte)(128+opcode);b[1]=(byte)(k==2?n:126);
  if(k==4){b[2]=(byte)(n>>8);b[3]=(byte)n;}
  Buffer.BlockCopy(body,0,b,k,n);
  lock(queue){
   if(queue.Count>150){client.Close();return;}
   queue.Enqueue(b);
   if(!sending){sending=true;ThreadPool.QueueUserWorkItem(_=>Flush());}
  }
 }
 int Read(){int n=stream.ReadByte();if(n<0)throw new EndOfStreamException();return n;}
 string Receive(){
  for(;;){
   int type=Read(),length=Read();
   if((length&128)==0||!(type==129||type==136||type==137||type==138))throw new IOException();
   int n=length&127;
   if(n==127||type!=129&&n>=126)throw new IOException();
   if(n==126)n=Read()*256+Read();
   if(n>512)throw new IOException();
   byte[] mask={ (byte)Read(), (byte)Read(), (byte)Read(), (byte)Read() },p=new byte[n];
   for(int i=0;i<n;i++)p[i]=(byte)(Read()^mask[i%4]);
   if(type==136)throw new EndOfStreamException();
   string s=Encoding.UTF8.GetString(p);
   if(type==129)return s;
   if(type==137)Send(s,10);
  }
 }
 bool Handshake(){
  var req=new StringBuilder();
  int last=0;
  while(last!=0x0d0a0d0a){int v=Read();req.Append((char)v);last=unchecked((last<<8)|v);if(req.Length>8192)throw new IOException();}
  string[] h=req.ToString().Split(new[]{"\r\n"},StringSplitOptions.None);
  var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
  foreach(var line in h){int i=line.IndexOf(':');if(i>0)headers[line.Substring(0,i)]=line.Substring(i+1).Trim();}
  bool stats=h[0]=="GET /stats HTTP/1.1";
  var ip=((IPEndPoint)client.Client.RemoteEndPoint).Address;
  // Only game files opened directly on each PC are clients.
  if(stats?!IPAddress.IsLoopback(ip):!Program.Server||h[0]!="GET /race HTTP/1.1")throw new IOException();
  if(headers["Origin"]!="null"||headers["Sec-WebSocket-Version"]!="13"||!headers["Upgrade"].Equals("websocket",StringComparison.OrdinalIgnoreCase))throw new IOException();
  string key=headers["Sec-WebSocket-Key"];
  if(Convert.FromBase64String(key).Length!=16)throw new IOException();
  using(var sha=SHA1.Create()){
   string accept=Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes(key+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
   var reply=Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: "+accept+"\r\n\r\n");
   stream.Write(reply,0,reply.Length);
  }
  return stats;
 }
 public void Run(){
  bool stats=false;
  try{
   stats=Handshake();
   if(stats){
    Interlocked.Increment(ref Program.Watching);
    while(!client.Client.Poll(1000,SelectMode.SelectRead)){
     Send(Metrics.Last);Thread.Sleep(975);
    }
    return;
   }
   var join=Receive().Split('|');
   if(join.Length!=4||join[0]!="J3"||!Regex.IsMatch(join[1],@"^[0-5][0-2][01]$")||
      !Regex.IsMatch(join[2],@"^[a-zA-Z0-9а-яА-ЯёЁ _-]{1,16}$")||
      !Regex.IsMatch(join[3],@"^[0-5],(1[01]|[0-9]),[0-4](,[0-3]){10}$"))return;
   name=join[2];profile=name+","+join[3];
   client.ReceiveTimeout=18000;
   lock(Program.Rooms){
    room=Program.Rooms.FirstOrDefault(r=>r.key==join[1]&&!r.locked&&r.players.Count<6);
    if(room==null){room=new Room(join[1]);Program.Rooms.Add(room);}
    room.players.Add(this);room.notify=0;
   }
   int count=0;long stamp=0;
   for(;;){
    string msg=Receive();
    long now=Program.Clock.ElapsedMilliseconds;
    if(now-stamp>1000){count=0;stamp=now;}
    if(++count>180)break;
    lock(Program.Rooms){
     if(msg=="R"&&room.locked)ready=true;
     else if(msg=="P")Send("P");
     else if(msg.StartsWith("I")&&room.locked){
      int a;if(!int.TryParse(msg.Substring(1),out a)||a<0||a>16383)break;
      input=(input&~63)|a;
     }
    }
   }
  }catch(Exception e){if(!(e is IOException||e is SocketException||e is ObjectDisposedException))Console.WriteLine("Соединение закрыто");}
  finally{
   if(stats)Interlocked.Decrement(ref Program.Watching);
   lock(Program.Rooms){Closed=true;if(room!=null)room.notify=0;}
   client.Close();Interlocked.Decrement(ref Program.Active);
  }
 }
}
sealed class Room {
 public string key;
 public List<Peer> players=new List<Peer>();
 public bool locked;
 public long notify,deadline,started;
 int tick;
 public Room(string k){key=k;}
 public bool Update(long now){
  if(!locked)players.RemoveAll(p=>p.Closed);
  int count=players.Count(p=>!p.Closed);
  if(count==0)return false;
  if(!locked){
   if(count<2)deadline=0;
   else if(deadline==0)deadline=now+8000;
   if(count==6||deadline>0&&now>=deadline){
    locked=true;deadline=now+55000;
    string list=String.Join("|",players.Select(p=>p.profile));
    for(int i=0;i<count;i++)players[i].Send("S|"+i+"|"+list);
   }else if(now>=notify){
    notify=now+500;
    string list="L|"+(deadline==0?0:(deadline-now+999)/1000)+"|"+String.Join("|",players.Select(p=>p.name));
    foreach(var p in players)p.Send(list);
   }
  }else if(started==0){
   if(count<2||now>=deadline){
    foreach(var p in players)p.Send("E|Старт отменён. Нужны два подключённых игрока.");
    return false;
   }
   if(players.All(p=>p.Closed||p.ready))started=now;
  }else{
   if(now-started>600000){foreach(var p in players)p.Send("E|Время заезда истекло");return false;}
   // One authoritative sequence of controls, four physics steps per packet.
   while(tick*1000L<(now-started)*30){
    string frame="T|"+String.Join(",",players.Select(p=>p.Closed?"-1":p.input.ToString()));
    foreach(var p in players){p.input&=63;p.Send(frame);}
    tick++;
   }
  }
  return true;
 }
}
class Program{
 public static Stopwatch Clock=Stopwatch.StartNew();
 public static int Active,Watching;
 public static List<Room> Rooms=new List<Room>();
#if HOST
 public static readonly bool Server=true;
#else
 public static readonly bool Server=false;
#endif
 static bool Private(IPAddress ip){
  byte[] a=ip.GetAddressBytes();
  return a.Length==4&&(a[0]==10||a[0]==172&&a[1]>=16&&a[1]<=31||a[0]==192&&a[1]==168);
 }
 static void Open(){
  string path=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"APEX 67.html");
  if(!File.Exists(path))throw new FileNotFoundException("Рядом с программой должен лежать файл APEX 67.html");
  var edge=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),@"Microsoft\Edge\Application\msedge.exe");
  var link=new Uri(path).AbsoluteUri+(Server?"#host":"#monitor");
  if(File.Exists(edge))Process.Start(edge,"\""+link+"\"");
  else Process.Start(new ProcessStartInfo(link){UseShellExecute=true});
 }
 static void Listen(IPAddress bind,int port){
  var l=new TcpListener(bind,port);l.Start(24);
  new Thread(()=>{
   while(true){
    var c=l.AcceptTcpClient();
    if(Interlocked.Increment(ref Active)>40){Interlocked.Decrement(ref Active);c.Close();continue;}
    var peer=new Peer(c);new Thread(peer.Run){IsBackground=true}.Start();
   }
  }){IsBackground=true}.Start();
 }
 static void Main(string[] args){
  Console.OutputEncoding=Encoding.UTF8;
  bool test=args.Contains("--test");
  int port=Server?6767:6768;
  try{
   Listen(IPAddress.Loopback,port);
#if HOST
   Console.WriteLine("APEX 67  /  СЕРВЕР  •  2–6 игроков");
   Console.WriteLine("На этом ПК выберите «По сети» и адрес 127.0.0.1:6767.");
   if(!test){
    foreach(var nic in NetworkInterface.GetAllNetworkInterfaces().Where(n=>n.OperationalStatus==OperationalStatus.Up)){
     foreach(var u in nic.GetIPProperties().UnicastAddresses.Where(x=>Private(x.Address))){
      try{Listen(u.Address,port);Console.WriteLine("Адрес для друзей в вашей сети   "+u.Address+":"+port+"   "+nic.Name);}catch(SocketException){}
     }
    }
    Console.WriteLine("У каждого игрока должна быть открыта своя копия APEX 67.html.");
    Console.WriteLine("Выберите одинаковую трассу, заполнение ботами и сложность.");
   }
#else
   Console.WriteLine("APEX 67  /  Счётчики Windows. Оставьте это окно открытым во время игры.");
#endif
   Console.WriteLine("Для остановки закройте окно.");
   new Thread(Metrics.Poll){IsBackground=true}.Start();
   if(!test)Open();
   long activeUntil=90000;
   while(true){
    long now=Clock.ElapsedMilliseconds;
    if(Watching>0)activeUntil=now+12000;
    if(!Server&&!test&&now>activeUntil)return;
    lock(Rooms){Rooms.RemoveAll(r=>!r.Update(now));}
    Thread.Sleep(Rooms.Count>0?5:100);
   }
  }catch(SocketException){
   Console.WriteLine("Порт "+port+" занят. Проверьте уже открытое окно APEX 67.");
   if(!test){try{Open();}catch{}Thread.Sleep(2500);}
  }catch(Exception e){Console.WriteLine(e.Message);if(!test)Console.ReadLine();}
 }
}
