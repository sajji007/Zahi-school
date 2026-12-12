; Lets the phones on the school WiFi reach this computer (port 8787), without a Windows Firewall prompt.
!macro customInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Zahi School LAN"'
  nsExec::Exec 'netsh advfirewall firewall add rule name="Zahi School LAN" dir=in action=allow protocol=TCP localport=8787 profile=any'
!macroend
!macro customUnInstall
  nsExec::Exec 'netsh advfirewall firewall delete rule name="Zahi School LAN"'
!macroend
