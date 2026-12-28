"""비공개 폴더의 자료를 Supabase에 올린다. 올리는 함수(sql/ingest.sql)를 만든 동안에만 된다.

1. python3 tools/upload.py token <토큰 파일>          새 토큰을 만들고 해시와 기한을 찍는다
2. sql/ingest.sql의 TOKEN_SHA256과 UNTIL을 바꿔 실행한다
3. python3 tools/upload.py send <토큰 파일> <절.json...>
4. python3 tools/upload.py src <토큰 파일> <기준 폴더> <파일...>   제작 원본을 비공개 표 math_src에 남긴다
5. math_ingest 함수를 지운다
"""
import datetime, hashlib, json, os, secrets, sys, urllib.error, urllib.request

CFG = json.load(open(os.path.join(os.path.dirname(__file__), "..", "src", "config.json")))


def call(token, kind, key, payload):
    r = urllib.request.Request(CFG["url"] + "/rest/v1/rpc/math_ingest", json.dumps(dict(token=token, kind=kind, key=key, payload=payload)).encode(), {"apikey": CFG["key"], "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=60) as f:
            print(key, json.load(f))
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{key}: {e.code} {e.read().decode()[:200]}")


def main(a):
    if a[0] == "token":
        t = secrets.token_urlsafe(32)
        with open(os.open(a[1], os.O_CREAT | os.O_WRONLY | os.O_TRUNC, 0o600), "w") as f:
            f.write(t)
        print(hashlib.sha256(t.encode()).hexdigest(), (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=1)).isoformat(timespec="seconds"))
        return
    token = open(a[1]).read()
    if a[0] == "send":
        for f in a[2:]:
            s = open(f).read()
            call(token, "topic", json.loads(s)["id"], s)
    if a[0] == "src":
        for f in a[3:]:
            call(token, "src", os.path.relpath(f, a[2]), open(f).read())


if __name__ == "__main__":
    main(sys.argv[1:])
