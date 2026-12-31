<?php

namespace App\Support;

/**
 * The website's address as another device sees it, for links that are scanned from a QR code.
 * SITE_URL in .env is used when it is set (a published site). While the project runs on a computer it is the
 * computer's address on the Wi-Fi, read each time because it changes from one network to another.
 */
class SiteAddress
{
    public static function forOtherDevices(): ?string
    {
        $configured = rtrim((string) config('app.site_url'), '/');
        if ($configured !== '') {
            return $configured;
        }
        if (!app()->environment('local', 'testing')) {
            return null;
        }
        $ip = self::networkIp();
        return $ip ? "http://{$ip}:8080" : null;
    }

    private static function networkIp(): ?string
    {
        // Choosing a UDP route sends nothing; it only tells which network card this computer uses
        $socket = @stream_socket_client('udp://192.0.2.1:9', $errno, $error, 1);
        if ($socket) {
            $ip = explode(':', (string) stream_socket_get_name($socket, false))[0];
            fclose($socket);
            if (self::usable($ip)) {
                return $ip;
            }
        }
        foreach (gethostbynamel((string) gethostname()) ?: [] as $ip) {
            if (self::usable($ip)) {
                return $ip;
            }
        }
        return null;
    }

    private static function usable(string $ip): bool
    {
        return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false
            && !str_starts_with($ip, '127.') && !str_starts_with($ip, '169.254.') && $ip !== '0.0.0.0';
    }
}
