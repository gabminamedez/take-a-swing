-- security_invoker so the view respects RLS of the caller; it is also not granted
-- to client roles (all access goes through the server).
CREATE VIEW "leaderboard_stats" WITH (security_invoker = true) AS
SELECT
  p.id AS user_id,
  p.display_name,
  p.avatar_url,
  COALESCE(SUM(g.points), 0)::int AS total_points,
  COUNT(g.id)::int AS games_completed,
  COALESCE(ROUND(SUM(g.points)::numeric / NULLIF(COUNT(g.id), 0), 1), 0) AS points_per_game,
  COALESCE(ROUND(100.0 * COUNT(g.id) FILTER (WHERE g.status = 'won') / NULLIF(COUNT(g.id), 0), 1), 0) AS win_pct,
  COUNT(g.id) FILTER (WHERE g.status = 'won' AND g.points = 100)::int AS home_runs
FROM "profiles" p
LEFT JOIN "games" g ON g.user_id = p.id AND g.status IN ('won', 'lost')
GROUP BY p.id;
--> statement-breakpoint
REVOKE ALL ON "leaderboard_stats" FROM anon, authenticated;
