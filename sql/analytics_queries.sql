-- SQL Analytical Aggregations powering the Portfolio Infographics & Telemetry

-- 1. Skill Domain Breakdown (counts strictly derived from verified skills table)
SELECT category, COUNT(*) AS skill_count
FROM skills
WHERE is_visible = 1
GROUP BY category
ORDER BY skill_count DESC, category ASC;

-- 2. Certification Issuer & Category Breakdown
SELECT issuer, category, COUNT(*) AS cert_count
FROM certifications
WHERE is_visible = 1
GROUP BY issuer, category
ORDER BY cert_count DESC, issuer ASC;

-- 3. Timeline Milestone Distribution
SELECT item_type, COUNT(*) AS milestone_count
FROM timeline_items
WHERE is_visible = 1
GROUP BY item_type;

-- 4. Engagement Telemetry Summary by Event Type
SELECT event_type, COUNT(*) AS total_events
FROM analytics_events
GROUP BY event_type
ORDER BY total_events DESC;
