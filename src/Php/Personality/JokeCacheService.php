<?php
declare(strict_types=1);

namespace Ragnamox\Personality;


if (!defined('ABSPATH')) {
    exit;
}

final class JokeCacheService
{
    public const TRANSIENT_KEY = 'ragnamox_jokes_v1';
    public const BACKOFF_KEY = 'ragnamox_jokes_backoff';
    public const RATE_LIMIT_KEY = 'ragnamox_jokes_refresh_lock';
    public const CACHE_TTL = 12 * HOUR_IN_SECONDS;
    public const BACKOFF_TTL = 30 * MINUTE_IN_SECONDS;
    public const REFRESH_COOLDOWN = 60;
    private const API_URL = 'https://v2.jokeapi.dev/joke/Programming,Misc,Pun?blacklistFlags=nsfw,religious,political,racist,sexist,explicit&type=single&amount=10';
    private const MAX_JOKE_LEN = 220;

    /**
     * Classic, well-known developer jokes used only when JokeAPI is unreachable or cache is empty.
     *
     * @return list<string>
     */
    public static function fallbackJokes(): array
    {
        return [
            "There are 10 types of people in the world: those who understand binary, and those who don't.",
            "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?'",
            'Why do programmers prefer dark mode? Because light attracts bugs.',
            'It works on my machine.',
            '99 little bugs in the code. Take one down, patch it around — 127 little bugs in the code.',
            'Weeks of coding can save you hours of planning.',
            'A QA engineer walks into a bar. Orders 0 beers. Orders 999999999 beers. Orders -1 beers.',
            'CSS is easy. Centering a div is a lifestyle choice.',
        ];
    }

    /**
     * Non-blocking read: never hits the external network during page render.
     *
     * @return list<string>
     */
    public function getCachedJokes(): array
    {
        if (function_exists('get_transient')) {
            $cached = get_transient(self::TRANSIENT_KEY);
            if (is_array($cached) && $cached !== []) {
                $clean = [];
                foreach ($cached as $item) {
                    if (is_string($item) && trim($item) !== '') {
                        $clean[] = $item;
                    }
                }
                if ($clean !== []) {
                    return $clean;
                }
            }
        }

        return self::fallbackJokes();
    }

    public function getRandomJoke(): string
    {
        $jokes = $this->getCachedJokes();
        if ($jokes === []) {
            return self::fallbackJokes()[0];
        }
        $idx = function_exists('wp_rand') ? wp_rand(0, count($jokes) - 1) : array_rand($jokes);
        return $jokes[$idx];
    }

    public function needsRefresh(): bool
    {
        if (!function_exists('get_transient')) {
            return false;
        }
        if (get_transient(self::BACKOFF_KEY)) {
            return false;
        }
        $cached = get_transient(self::TRANSIENT_KEY);
        return !is_array($cached) || $cached === [];
    }

    /**
     * Fetch a fresh batch of single-line English jokes from JokeAPI.
     * Respects negative backoff and short timeout so offline sites never stall.
     *
     * @return array{ok: bool, jokes: list<string>, source: string}
     */
    public function refreshFromApi(bool $force = false): array
    {
        if (!function_exists('wp_safe_remote_get') || !function_exists('set_transient')) {
            return ['ok' => false, 'jokes' => self::fallbackJokes(), 'source' => 'fallback'];
        }

        if (!$force && get_transient(self::BACKOFF_KEY)) {
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'backoff'];
        }

        if (get_transient(self::RATE_LIMIT_KEY)) {
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'rate_limited'];
        }
        set_transient(self::RATE_LIMIT_KEY, 1, self::REFRESH_COOLDOWN);

        $response = wp_safe_remote_get(self::API_URL, [
            'timeout' => 2.5,
            'redirection' => 2,
            'headers' => ['Accept' => 'application/json'],
        ]);

        if (is_wp_error($response)) {
            set_transient(self::BACKOFF_KEY, 1, self::BACKOFF_TTL);
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'fallback'];
        }

        $code = (int) wp_remote_retrieve_response_code($response);
        if ($code !== 200) {
            set_transient(self::BACKOFF_KEY, 1, self::BACKOFF_TTL);
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'fallback'];
        }

        $body = (string) wp_remote_retrieve_body($response);
        $decoded = json_decode($body, true);
        if (!is_array($decoded) || !empty($decoded['error'])) {
            set_transient(self::BACKOFF_KEY, 1, self::BACKOFF_TTL);
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'fallback'];
        }

        $rawJokes = [];
        if (isset($decoded['jokes']) && is_array($decoded['jokes'])) {
            foreach ($decoded['jokes'] as $entry) {
                if (is_array($entry) && isset($entry['joke']) && is_string($entry['joke'])) {
                    $rawJokes[] = $entry['joke'];
                }
            }
        } elseif (isset($decoded['joke']) && is_string($decoded['joke'])) {
            $rawJokes[] = $decoded['joke'];
        }

        $clean = [];
        foreach ($rawJokes as $raw) {
            $text = wp_strip_all_tags($raw);
            $text = sanitize_textarea_field($text);
            $text = trim((string) preg_replace('/\s+/', ' ', $text));
            if ($text === '') {
                continue;
            }
            if (strlen($text) > self::MAX_JOKE_LEN) {
                $text = rtrim(substr($text, 0, self::MAX_JOKE_LEN - 1)) . '…';
            }
            if (!in_array($text, $clean, true)) {
                $clean[] = $text;
            }
        }

        if ($clean === []) {
            set_transient(self::BACKOFF_KEY, 1, self::BACKOFF_TTL);
            return ['ok' => false, 'jokes' => $this->getCachedJokes(), 'source' => 'fallback'];
        }

        delete_transient(self::BACKOFF_KEY);
        set_transient(self::TRANSIENT_KEY, $clean, self::CACHE_TTL);

        return ['ok' => true, 'jokes' => $clean, 'source' => 'jokeapi'];
    }
}
