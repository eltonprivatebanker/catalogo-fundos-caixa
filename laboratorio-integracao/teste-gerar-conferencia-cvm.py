import json, pathlib, runpy, tempfile, hashlib, sys, copy
P=pathlib.Path(__file__).parent
M=runpy.run_path(str(P/"gerar-conferencia-cvm.py"))
with tempfile.TemporaryDirectory() as t:
    out=pathlib.Path(t)
    src=P.parent/"conferencia-cvm-dados"
    idx=json.loads((src/"indice.json").read_bytes())
    e=idx["snapshots"][0]; raw=(src/e["arquivo"]).read_bytes(); assert hashlib.sha256(raw).hexdigest()==e["sha256"]
    snap=json.loads(raw); assert snap["total"]==len(snap["rows"])==210 and snap["cotas"]==sum(r["cota"] is not None for r in snap["rows"])
    M["publish"](out,snap); M["publish"](out,snap)
    new=copy.deepcopy(snap);new["run_id"]-=1;new["referencia"]="2020-01-01"; M["publish"](out,new)
    assert json.loads((out/"indice.json").read_bytes())["snapshots"][0]["run_id"]==snap["run_id"]
    new=copy.deepcopy(snap);new["cotas"]-=1
    try:M["publish"](out,new)
    except ValueError:pass
    else:raise AssertionError("snapshot imutavel alterado")
print("Historico, integridade, ordenacao e idempotencia OK")
