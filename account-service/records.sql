-- One-time award for current unique eligible world records.
WITH entries AS (
 SELECT 'arcade' AS kind,a.game AS board,a.user_id,
   CASE WHEN a.game IN ('bigtowertinysquare','bigtowertinysquare2') THEN -a.score ELSE a.score END AS value
 FROM arcade_scores a JOIN users u ON u.id=a.user_id
 WHERE u.banned=0 AND u.suspended_until<=CAST(strftime('%s','now') AS INTEGER)*1000
 AND a.game IN ('slope','cleggycar','reincarnage','bigtowertinysquare2','subwaysurfers','stack','flappybird','bigtowertinysquare','snowrider3d','crossyroad','deathrun3d','chromedino','colorswitch')
 UNION ALL
 SELECT 'polytrack',p.track,p.user_id,-p.frames
 FROM poly_records p JOIN users u ON u.id=p.user_id
 WHERE u.banned=0 AND u.suspended_until<=CAST(strftime('%s','now') AS INTEGER)*1000
 AND p.track IN ('5803f9e963625804e3de3246d043dc7dde847aa32e991f7f7326b0453f1fa038','7eac4fee1111152cfba4d3737410264ca0f22c7f5a2211e79f0099589b8b48c0','148826aa16ffaa23dbc453b32cff05e025ddbce1773fc7733cc13d218926515a','93c7363dfea7fb09ca1d23b72cad5df43a30841d41c8ff25fb544c85bb03c7ae','7603aaeffa1989a649dfaa8e1804bed4481b49df233e377687d0669899566e52','c117823cf6788e3247b9ee63a0c091c07352bbe352c650a7790dc6718148c2fa','e4bcaca3a583bb0eb62a700a69d14e89c852f0c5bf740fca76e0519ebdfc9ab1','7239b17057127936907a805b0caa5d8c6f6c97eca9bdabf1a5312dce479629b7','99864b635d1891d22e17eb9267527a07a92c49c0f02893729fa2ded90e3ca0f9','a5341fe706097cff2a3812a3fc0d87399254557328351ae8e5c882700fc1a196','7d134c939df80c676a258266201beedd3b93572d5603f3ff4339ff8679803715','2fe4bd46b0075cc25fc770ce50adbb68447cf493c999635bb272d231811dd264','c20b4ee3cd517ca6cae7e43f047548757287fbd08ba81b97892a3ef520159a34','88647ea04145fbbbb19b55f1590e038fb0378acb2571110f02cb545cc46b0d57','2806030c503abb41a1a26fa9a570888be14296172bb273798ef0ad87a108a2ec','4697ea67b18c3f49b30a3d8884602115536650bc5435c88e3732e64d21a72d33','e5d084e06db4ab71196fea44efeceb23c8561266a78669c324a38f92581fe2db')
), ranked AS (
 SELECT *,COUNT(*) OVER(PARTITION BY kind,board) AS players,
 COUNT(*) OVER(PARTITION BY kind,board,value) AS ties,
 MAX(value) OVER(PARTITION BY kind,board) AS best FROM entries
)
INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created)
SELECT user_id,CASE WHEN kind='polytrack' THEN 'record:polytrack:' || board ELSE 'record:' || board END,
 CASE WHEN players>=300 THEN 5000 WHEN players>=200 THEN 4000
 WHEN players>=100 THEN 2750 WHEN players>=50 THEN 1750
 WHEN players>=25 THEN 1000 WHEN players>=10 THEN 500 ELSE 250 END,
 CAST(strftime('%s','now') AS INTEGER)*1000
FROM ranked WHERE value=best AND ties=1 AND players>=5;
