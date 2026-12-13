using System.Diagnostics;
class RemoveCozyplay {
 static void Main(){
  Process.Start(new ProcessStartInfo(System.IO.Path.Combine(System.Environment.SystemDirectory,"msiexec.exe"),"/x {4DEBC955-1EFD-44CF-99C3-2C66C3ABF1EE}"){UseShellExecute=false});
 }
}
