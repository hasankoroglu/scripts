Get-SPServer | Where-Object { $_.Role -ne "Invalid" } | Sort-Object Address | ForEach-Object {
    $serverName = $_.Address
    try {
        # DNS üzerinden sunucu adının IP adresini (IPv4) çözümle
        $ipAddress = [System.Net.Dns]::GetHostAddresses($serverName) | 
                     Where-Object { $_.AddressFamily -eq 'InterNetwork' } | 
                     Select-Object -ExpandProperty IPAddressToString -First 1
    }
    catch {
        $ipAddress = "IP Çözümlenemedi"
    }

    # Sonucu yeni bir nesne olarak ekrana bas
    [PSCustomObject]@{
        "Sunucu Adi" = $serverName
        "IP Adresi"  = $ipAddress
    }
} | Format-Table -AutoSize