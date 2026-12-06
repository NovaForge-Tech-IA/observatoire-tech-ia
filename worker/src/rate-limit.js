export function retryAfterSeconds(windowSeconds) {
  return windowSeconds - (Math.floor(Date.now() / 1000) % windowSeconds);
}

export async function consumeActionLimit(env, userId, action, limit, windowSeconds) {
  const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
  const bucketKey = action + ":" + userId;
  const result = await env.DB.prepare(
    "INSERT INTO api_action_limits (bucket_key, window_start, request_count) " +
    "VALUES (?, ?, 1) ON CONFLICT(bucket_key) DO UPDATE SET " +
    "request_count = CASE WHEN api_action_limits.window_start = excluded.window_start " +
    "THEN api_action_limits.request_count + 1 ELSE 1 END, " +
    "window_start = excluded.window_start " +
    "WHERE api_action_limits.window_start != excluded.window_start " +
    "OR api_action_limits.request_count < ?"
  ).bind(bucketKey, windowStart, limit).run();
  return Number(result.meta?.changes || 0) === 1;
}
