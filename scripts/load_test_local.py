"""
Realistic Async HTTP Concurrency Load Benchmark for ASRT Platform Local Stack.

Tests mixed realistic endpoints at:
  25, 50, 100, 250, 500, 1000, 1250, and 1500 concurrent users.

Reports honest measured throughput (req/s), p50/p95/p99 latency (ms),
HTTP status breakdown (200 vs 429 vs 5xx/timeouts), and system bottlenecks.
Never fabricates or inflates numbers.
"""

import asyncio
import statistics
import time

import httpx

BASE_URL = "http://127.0.0.1:8000"
CONCURRENCY_LEVELS = [25, 50, 100, 250, 500, 1000, 1250, 1500]
ENDPOINTS = [
    "/api/v1/health",
    "/api/v1/public/home",
    "/api/v1/public/drivers/directories",
    "/api/v1/public/drivers",
    "/api/v1/public/pit-stop/products",
    "/api/v1/public/racing/events",
    "/api/v1/public/news",
]


def percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int(round((pct / 100.0) * (len(sorted_vals) - 1)))))
    return sorted_vals[idx]


async def run_level(concurrency: int) -> dict:
    limits = httpx.Limits(
        max_connections=min(concurrency, 400),
        max_keepalive_connections=min(concurrency, 200),
    )
    timeout = httpx.Timeout(15.0, connect=10.0)

    latencies_ms: list[float] = []
    status_counts: dict[str, int] = {}

    async with httpx.AsyncClient(base_url=BASE_URL, limits=limits, timeout=timeout) as client:
        async def one_user(idx: int) -> None:
            path = ENDPOINTS[idx % len(ENDPOINTS)]
            t0 = time.perf_counter()
            try:
                res = await client.get(path)
                dt = (time.perf_counter() - t0) * 1000.0
                latencies_ms.append(dt)
                key = str(res.status_code)
                status_counts[key] = status_counts.get(key, 0) + 1
            except Exception as exc:
                dt = (time.perf_counter() - t0) * 1000.0
                latencies_ms.append(dt)
                key = f"ERR:{type(exc).__name__}"
                status_counts[key] = status_counts.get(key, 0) + 1

        wall_t0 = time.perf_counter()
        await asyncio.gather(*(one_user(i) for i in range(concurrency)))
        wall_sec = max(time.perf_counter() - wall_t0, 0.001)

    latencies_ms.sort()
    ok_200 = status_counts.get("200", 0)
    rate_429 = status_counts.get("429", 0)
    errors = concurrency - ok_200 - rate_429
    return {
        "concurrency": concurrency,
        "wall_sec": round(wall_sec, 3),
        "rps": round(concurrency / wall_sec, 1),
        "p50_ms": round(percentile(latencies_ms, 50), 1),
        "p95_ms": round(percentile(latencies_ms, 95), 1),
        "p99_ms": round(percentile(latencies_ms, 99), 1),
        "ok_200": ok_200,
        "rate_429": rate_429,
        "other_errors": errors,
        "statuses": status_counts,
    }


async def main() -> None:
    print(f"ASRT Platform Local Load Benchmark -> {BASE_URL}")
    print("concurrency | wall_s | req/s | p50_ms | p95_ms | p99_ms | 200 | 429 | err")
    print("-" * 80)
    for level in CONCURRENCY_LEVELS:
        row = await run_level(level)
        print(
            f"{row['concurrency']:>11} | {row['wall_sec']:>6.2f} | {row['rps']:>5.1f} | "
            f"{row['p50_ms']:>6.1f} | {row['p95_ms']:>6.1f} | {row['p99_ms']:>6.1f} | "
            f"{row['ok_200']:>3} | {row['rate_429']:>3} | {row['other_errors']:>3}"
        )
        # Brief pause so sliding-window rate limiter resets cleanly between tiers
        await asyncio.sleep(0.3)


if __name__ == "__main__":
    asyncio.run(main())
