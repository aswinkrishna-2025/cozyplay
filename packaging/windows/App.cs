using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:System.Reflection.AssemblyTitle("Cozyplay")]
[assembly:System.Reflection.AssemblyProduct("Cozyplay")]
[assembly:System.Reflection.AssemblyVersion("1.0.0.0")]
class Cozyplay : Form {
 const string Home="https://aswinkrishna-2025.github.io/cozyplay/";
 readonly WebView2 view=new WebView2();
 readonly Label status=new Label();
 FormWindowState previous;
 readonly bool check;
 [STAThread]
 static int Main(string[] args){
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  Application.Run(new Cozyplay(args.Length==1 && args[0]=="--check"));
  return Environment.ExitCode;
 }
 Cozyplay(bool test){
  check=test;
  Text="Cozyplay"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  BackColor=Color.FromArgb(16,15,23);ForeColor=Color.White;
  StartPosition=FormStartPosition.CenterScreen;ClientSize=new Size(1220,755);
  MinimumSize=new Size(460,430);
  status.Dock=DockStyle.Fill;status.TextAlign=ContentAlignment.MiddleCenter;
  status.Font=new Font("Segoe UI",15);status.Text="Opening Cozyplay…";
  view.Dock=DockStyle.Fill;view.DefaultBackgroundColor=BackColor;
  Controls.Add(view);Controls.Add(status);status.BringToFront();
  status.Click+=delegate{if(view.CoreWebView2!=null)view.CoreWebView2.Navigate(Home);};
  if(check){Opacity=0;ShowInTaskbar=false;Environment.ExitCode=2;}
  Shown+=Open;
 }
 async void Open(object sender,EventArgs args){
  try{
   var environment=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Cozyplay","Browser"));
   await view.EnsureCoreWebView2Async(environment);
   var web=view.CoreWebView2;
   web.Settings.AreDevToolsEnabled=false;
   web.Settings.IsStatusBarEnabled=false;
   web.Settings.AreDefaultContextMenusEnabled=true;
   web.NavigationStarting+=(s,e)=>{if(!e.Uri.StartsWith(Home,StringComparison.Ordinal))e.Cancel=true;};
   web.NewWindowRequested+=(s,e)=>{e.Handled=true;};
   web.ContainsFullScreenElementChanged+=delegate{
    if(web.ContainsFullScreenElement){
     previous=WindowState;WindowState=FormWindowState.Normal;
     FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;
    }else{FormBorderStyle=FormBorderStyle.Sizable;WindowState=previous;}
   };
   web.NavigationCompleted+=async(s,e)=>{
    if(e.IsSuccess){
     status.Hide();view.Focus();
     if(check){
      for(int i=0;i<30;i++){
       if(await web.ExecuteScriptAsync("!!window.direct && !!direct.invite() && !!document.getElementById('join')")=="true"){Environment.ExitCode=0;break;}
       await System.Threading.Tasks.Task.Delay(500);
      }
      Close();
     }
    }else{
     status.Show();status.Text="Check your connection and click here to retry.";
     if(check)Close();
    }
   };
   web.Navigate(Home);
  }catch(Exception){
   status.Text="Could not start Cozyplay. Check that Microsoft Edge WebView2 Runtime is installed.";
   if(check)Close();
  }
 }
}
