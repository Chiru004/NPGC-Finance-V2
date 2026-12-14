package com.npgc.finance.service;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

@Service
public class ReportRateLimitService {

    private static final long COOLDOWN_SECONDS = 60;

    private static final int MAX_REQUESTS_PER_HOUR = 30;

    private final Map<String, Instant> lastRequests =
            new HashMap<>();

    private final Deque<Instant> globalRequests =
            new ArrayDeque<>();

    public synchronized long checkAndRecordRequest(
            String username) {

        Instant now = Instant.now();

        Instant oneHourAgo =
                now.minus(Duration.ofHours(1));

        // Remove expired global request records

        while (!globalRequests.isEmpty()
                && !globalRequests.peekFirst()
                        .isAfter(oneHourAgo)) {

            globalRequests.removeFirst();
        }

        // Remove expired user cooldown records

        lastRequests.entrySet().removeIf(entry ->
                !entry.getValue()
                        .plusSeconds(COOLDOWN_SECONDS)
                        .isAfter(now));

        // Check individual user cooldown

        Instant lastRequest =
                lastRequests.get(username);

        if (lastRequest != null) {

            Instant nextAllowed =
                    lastRequest.plusSeconds(
                            COOLDOWN_SECONDS);

            if (nextAllowed.isAfter(now)) {

                return remainingSeconds(
                        now, nextAllowed);
            }
        }

        // Check global hourly limit

        if (globalRequests.size()
                >= MAX_REQUESTS_PER_HOUR) {

            Instant nextAllowed =
                    globalRequests.peekFirst()
                            .plus(Duration.ofHours(1));

            return remainingSeconds(
                    now, nextAllowed);
        }

        // Accept and record the request

        lastRequests.put(username, now);

        globalRequests.addLast(now);

        return 0;
    }

    private long remainingSeconds(
            Instant now,
            Instant nextAllowed) {

        long milliseconds =
                Duration.between(
                        now, nextAllowed).toMillis();

        return Math.max(
                1,
                (milliseconds + 999) / 1000);
    }
}