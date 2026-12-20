-- Roll up raw deliveries before joining. A retry mustn't multiply other stages.
WITH receipts AS (
  SELECT order_id,
         MAX(CASE WHEN stage = 'server' THEN status END) AS http,
         MAX(CASE WHEN stage = 'server' AND status BETWEEN 200 AND 299
                  THEN event_id END) AS server,
         COUNT(CASE WHEN stage = 'ga4' THEN 1 END) AS ga4,
         SUM(CASE WHEN stage = 'ga4' THEN cents ELSE 0 END) AS ga4_cents,
         MAX(CASE WHEN stage = 'api' THEN event_id END) AS api,
         COUNT(CASE WHEN stage = 'warehouse' THEN 1 END) AS bq
    FROM deliveries
   GROUP BY order_id
)
SELECT o.order_id AS id, o.local_time AS time, o.cents, o.web_id AS web, o.ads,
       r.http, r.server, COALESCE(r.ga4, 0) AS ga4,
       COALESCE(r.ga4_cents, 0) AS ga4_cents, r.api, COALESCE(r.bq, 0) AS bq,
       CASE WHEN r.ga4 IS NULL OR r.ga4 = 0 THEN 'missing'
            WHEN r.ga4 > 1 THEN 'repeated'
            WHEN r.ga4_cents <> o.cents THEN 'value'
            ELSE 'matched' END AS ga4_check
  FROM orders o LEFT JOIN receipts r ON o.order_id = r.order_id
 ORDER BY o.local_time, o.order_id
