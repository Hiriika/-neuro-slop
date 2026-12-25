using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
using System.Globalization;

// No drivers, admin rights, process lists or external services. Sample
// kernel time and the GPU engine counters already provided by Windows.
internal static class Metrics {
 [DllImport("kernel32.dll")] static extern bool GetSystemTimes(out long idle,out long kernel,out long user);
 [DllImport("pdh.dll",CharSet=CharSet.Unicode)] static extern uint PdhOpenQuery(string source,IntPtr user,out IntPtr query);
 [DllImport("pdh.dll",CharSet=CharSet.Unicode)] static extern uint PdhAddEnglishCounter(IntPtr query,string path,IntPtr user,out IntPtr counter);
 [DllImport("pdh.dll")] static extern uint PdhCollectQueryData(IntPtr query);
 [DllImport("pdh.dll",CharSet=CharSet.Unicode)] static extern uint PdhGetFormattedCounterArray(IntPtr counter,uint fmt,ref uint bytes,out uint count,IntPtr p);
 [DllImport("pdh.dll")] static extern uint PdhCloseQuery(IntPtr query);
 [StructLayout(LayoutKind.Sequential)] struct Value {public uint status;public double number;}
 [StructLayout(LayoutKind.Sequential)] struct Entry {public IntPtr name;public Value value;}
 static string Pc(double n){return Math.Round(Math.Max(0,Math.Min(100,n))).ToString(CultureInfo.InvariantCulture);}
 static string ReadGpu(IntPtr counter){
  uint size=0,count;
  PdhGetFormattedCounterArray(counter,0x200,ref size,out count,IntPtr.Zero);
  if(size==0||size>16000000)return "null";
  IntPtr p=Marshal.AllocHGlobal((int)size);
  try{
   if(PdhGetFormattedCounterArray(counter,0x200,ref size,out count,p)!=0)return "null";
   var engines=new Dictionary<string,double>();
   int stride=Marshal.SizeOf(typeof(Entry));
   double busiest=0;
   for(int i=0;i<count&&i*stride+stride<=size;i++){
    var e=(Entry)Marshal.PtrToStructure(IntPtr.Add(p,i*stride),typeof(Entry));
    if(e.value.status>1||double.IsNaN(e.value.number))continue;
    var id=Marshal.PtrToStringUni(e.name);
    if(id==null)continue;
    int offset=id.IndexOf("luid_",StringComparison.OrdinalIgnoreCase);
    if(offset<0)continue;
    string key=id.Substring(offset).Split('#')[0];
    double n;engines.TryGetValue(key,out n);
    engines[key]=n+e.value.number;busiest=Math.Max(busiest,engines[key]);
   }
   return engines.Count==0?"null":Pc(busiest);
  }finally{Marshal.FreeHGlobal(p);}
 }
 public static volatile string Last="[null,null]";
 public static void Poll(){
  long i0,k0,u0;GetSystemTimes(out i0,out k0,out u0);
  IntPtr query=IntPtr.Zero,counter=IntPtr.Zero;
  try{
   bool ok=PdhOpenQuery(null,IntPtr.Zero,out query)==0&&PdhAddEnglishCounter(query,@"\GPU Engine(*)\Utilization Percentage",IntPtr.Zero,out counter)==0;
   if(ok)PdhCollectQueryData(query);
   for(;;){
    Thread.Sleep(1000);
    long i,k,u;
    if(!GetSystemTimes(out i,out k,out u))continue;
    double delta=(k-k0)+(u-u0);
    string gpu="null";
    if(ok&&PdhCollectQueryData(query)==0)gpu=ReadGpu(counter);
    if(delta>0)Last="["+Pc(100*(1-(i-i0)/delta))+","+gpu+"]";
    i0=i;k0=k;u0=u;
   }
  }finally{if(query!=IntPtr.Zero)PdhCloseQuery(query);}
 }
}
