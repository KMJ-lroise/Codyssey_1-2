// Only use an insert, never upsert, so an existing project cannot be replaced.
export async function diagnose(client, uid, progress) {
  const key = crypto.randomUUID(),
    path = uid + "/" + crypto.randomUUID();
  const table = () => client.from("records");
  const bucket = client.storage.from("media");
  const match = { owner: uid, id: key };
  const body = {
    kind: "reviews",
    id: key,
    title: "Frame 하늘섬 연결 점검",
    date: new Date().toISOString().slice(0, 10),
    access: "비공개",
    text: "임시 기록",
  };
  let file = false,
    created = false;
  const errors = [];
  async function check(task) {
    const { error, data } = await task;
    if (error) throw error;
    return data;
  }
  let step = "개인 기록 권한 확인";
  try {
    progress(step);
    if (!(await check(client.rpc("allowed", { cap: "write" })))) throw Error();
    step = "비공개 기록 저장";
    progress(step);
    await check(table().insert({ ...match, body, kind: body.kind }));
    created = true;
    step = "저장한 기록 읽기";
    progress(step);
    const read = () => check(table().select("body").match(match).single());
    if ((await read()).body.title !== body.title) throw Error();
    step = "기록 수정";
    progress(step);
    await check(
      table()
        .update({ body: { ...body, text: "수정 확인" } })
        .match(match),
    );
    if ((await read()).body.text !== "수정 확인") throw Error();
    step = "비공개 확인";
    progress(step);
    if (
      (await check(client.rpc("showcase", { artist: uid, wanted: key }))).length
    )
      throw Error();
    step = "작은 시험 파일 업로드";
    progress(step);
    await check(
      bucket.upload(path, new Blob(["RE:FRAME"], { type: "text/plain" })),
    );
    file = true;
    step = "파일 읽기";
    progress(step);
    if ((await (await check(bucket.download(path))).text()) !== "RE:FRAME")
      throw Error();
  } catch {
    errors.push(step + " 단계에서 멈췄어요.");
  } finally {
    progress("임시 자료 정리");
    if (file)
      try {
        const removed = await check(bucket.remove([path]));
        if (!removed.length) throw Error();
      } catch {
        errors.push("임시 파일 삭제를 확인하지 못했어요.");
      }
    if (created)
      try {
        await check(table().delete().match(match).select("id").single());
      } catch {
        errors.push("목록에서 Frame 하늘섬 연결 점검 기록을 확인해 주세요.");
      }
  }
  return errors;
}
