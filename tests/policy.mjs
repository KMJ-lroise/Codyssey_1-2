import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const [a, b, r, code] = Array.from({ length: 4 }, () => crypto.randomUUID());
await db.exec(`create role supabase_auth_admin;create role anon;create role authenticated;create schema auth;create schema storage;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
grant usage on schema auth,storage to anon,authenticated;
create table storage.buckets(id text,name text,public boolean);
create table storage.objects(name text,bucket_id text);
insert into auth.users values('${a}','a@test.com',now()),('${b}','b@test.com',now());`);
await db.exec(readFileSync("supabase/schema.sql", "utf8"));
await db.exec(readFileSync("supabase/access.sql", "utf8"));
await db.exec("alter table auth.users add column raw_user_meta_data jsonb");
await db.exec(readFileSync("supabase/guard.sql", "utf8"));
await assert.rejects(
  db.exec(
    "insert into auth.users(id,email) values(gen_random_uuid(),'uninvited@example.org')",
  ),
);
await db.exec(readFileSync("supabase/gallery.sql", "utf8"));
await db.exec(readFileSync("supabase/version_feedback.sql", "utf8"));
const rows = async (sql) => (await db.query(sql)).rows;
await db.exec(`insert into members values('${a}','Owner','admin','{}');
insert into invites(token,mode,issuer) values('${code}','member','${a}');
set role authenticated;set app.uid='${a}';
insert into records values('${r}','${a}','projects','${JSON.stringify({ id: r, title: "A", kind: "projects", text: "secret", fields: { title: "공개" } })}');
set app.uid='${b}'`);
assert.equal((await rows("select * from records")).length, 0);
assert.equal((await rows("select * from showcase('" + a + "')")).length, 0);
await rows("select claim_invitation('" + code + "','B',true)");
await assert.rejects(rows("select claim_invitation('" + code + "','B',true)"));
assert.equal((await rows("select allowed('write') ok"))[0].ok, false);
await db.exec(
  `set app.uid='${a}';update members set rights='{team}',role='member' where uid='${b}';insert into team values('${r}','${b}');set app.uid='${b}'`,
);
const shared = await rows("select * from showcase(null)");
assert.equal(shared[0].body.title, "A");
assert.equal(shared[0].body.text, undefined);
await db.exec(
  `insert into feedback(record_id,version_id,text) values('${r}','${r}','note');delete from records;set app.uid='${a}'`,
);
assert.equal((await rows("select * from records")).length, 1);
assert.equal((await rows("select * from feedback")).length, 1);
const version = crypto.randomUUID();
await db.exec(
  `update records set body=body||jsonb_build_object('entries',jsonb_build_array(jsonb_build_object('id','${version}','teamVideo',true,'video','${a}/clip','text','personal')));set app.uid='${b}'`,
);
assert.equal(
  (await rows("select * from showcase(null)"))[0].body.entries[0].text,
  undefined,
);
assert.equal((await rows(`select team_media('${a}/clip') ok`))[0].ok, true);
const addVersionNote = () =>
  rows(
    `insert into feedback(record_id,version_id,text) values('${r}','${version}','2:05 edit')`,
  );
await addVersionNote();
assert.equal((await rows("select * from feedback")).length, 2);
assert.equal(
  (await rows("update feedback set read=true returning id")).length,
  0,
);
assert.equal(
  (await rows("update records set body=body returning id")).length,
  0,
);
await db.exec(
  `set app.uid='${a}';update feedback set state='수정 사항 반영',read=true where version_id='${version}';update records set body=jsonb_set(body,'{entries,0,teamVideo}','false');set app.uid='${b}'`,
);
assert.equal((await rows("select * from feedback")).length, 1);
assert.equal((await rows(`select team_media('${a}/clip') ok`))[0].ok, false);
await assert.rejects(addVersionNote());
await db.exec(`set app.uid='${a}'`);
assert.equal(
  (await rows("select * from feedback where read and state='수정 사항 반영'"))
    .length,
  1,
);
console.log(
  "PASS version notes and media revoked together, owner retains history",
);
console.log(
  "PASS owner, pending, one-time invitation, collaborator, field privacy, feedback, deletion protection",
);
await db.exec(
  `update records set body=body||jsonb_build_object('access','전체 공개','fields','{"cover":"공개"}'::jsonb,'cover','${a}/poster','finalFile','${a}/film'); reset role; set role anon; set app.uid='';`,
);
assert.equal(
  (await rows(`select shared_asset('${a}/poster') as ok`))[0].ok,
  true,
);
assert.equal(
  (await rows(`select shared_asset('${a}/film') as ok`))[0].ok,
  false,
);
await db.exec(
  `reset role; update records set body=body||'{"ends":"2000-01-01"}';set role anon;`,
);
assert.equal(
  (await rows(`select shared_asset('${a}/poster') as ok`))[0].ok,
  false,
);
console.log("PASS public cover, private final file, expired link");
await db.close();
