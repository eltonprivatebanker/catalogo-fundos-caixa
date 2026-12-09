"""V932.2 — validação de publicação do snapshot experimental.
Não publica diretamente; a Action só substitui o arquivo após esta validação.
"""
import argparse, hashlib, json, math
from collections import Counter
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

PERIODS=("dia","mes","ano","12m")
def read(p): return json.loads(Path(p).read_text(encoding="utf-8-sig"))
def require(ok, msg):
    if not ok: raise ValueError(msg)
def number(x):
    n=Decimal(str(x))
    require(n.is_finite(),"Número inválido")
    return n
def identity(r):
    c=r.get("candidato")
    return (c["cnpj_financeiro"],c["id_registro_classe"],c.get("id_subclasse")) if c else None
def validate(d, asset_hash):
    require(d.get("versao")=="931.4" and all(d.get(k) is False for k in ("homologado","aplicar","publicar")),"Snapshot não experimental")
    require(d["sha256_asset"]==asset_hash,"Cadastro comercial incompatível")
    end=date.fromisoformat(d["data_referencia"])
    require(end<=datetime.now(ZoneInfo("America/Sao_Paulo")).date(),"Data futura")
    rows=d["registros"]; ids={r["codigo_siico"]:r for r in rows}
    require(len(rows)==len(ids)==d["resumo"]["total"] and len(rows)>0,"Inventário inválido")
    keys=[identity(r) for r in rows if r["candidato"]]
    require(len(keys)==len(set(keys))==d["resumo"]["candidatos"],"Identidades duplicadas")
    signatures={}; counts=Counter(); with_cota=0
    for r in rows:
        q=r["cota_data_comum"]; has=q is not None
        if has:
            require(identity(r) is not None and number(q)>0 and r["financeiro"]["status"]=="cotas_localizadas_experimental","Cota inválida")
            with_cota+=1
        for p in PERIODS:
            x=r["rentabilidades"][p]
            require(x["fim"]==d["data_referencia"],"Data final divergente")
            if x["status"]!="calculado_preliminar":
                require(x["retorno_pct"] is None and x["percentual_cdi"] is None,"Valor indevido em pendência")
                continue
            require(has and date.fromisoformat(x["base"])<end and type(x["dias_cdi"]) is int and x["dias_cdi"]>0,"Intervalo inválido")
            cdi=number(x["cdi_pct"]); ret=number(x["retorno_pct"]); ratio=number(x["percentual_cdi"])
            require(cdi>0 and abs(ret/cdi*100-ratio)<Decimal("0.0000001"),"CDI incompatível")
            sig=(x["base"],x["fim"],x["dias_cdi"],cdi)
            require(p not in signatures or signatures[p]==sig,"Períodos não uniformes")
            signatures[p]=sig; counts[p]+=1
    require(with_cota==d["resumo"]["data_comum"] and with_cota>0,"Cobertura incompatível")
    for p in PERIODS: require(counts[p]==d["resumo"]["periodos"][p].get("calculado_preliminar",0),"Total por período incompatível")
    return ids, counts, with_cota
def approve(old,new,asset_hash):
    o,oc,oq=validate(old,asset_hash); n,nc,nq=validate(new,asset_hash)
    require(new["data_referencia"]>=old["data_referencia"],"Data-base retrocedeu")
    require(o.keys()==n.keys(),"Inventário mudou: revisão cadastral necessária")
    for k in o:
        require(o[k]["cnpj_caixa"]==n[k]["cnpj_caixa"] and o[k]["nome_caixa"]==n[k]["nome_caixa"],"Produto mudou: "+k)
        if identity(o[k]):
            require(identity(o[k])==identity(n[k]),"Identidade anterior alterada: "+k)
        if o[k]["cota_data_comum"] is not None:
            require(n[k]["cota_data_comum"] is not None,"Perda de cota: "+k)
        for p in PERIODS:
            if o[k]["rentabilidades"][p]["status"]=="calculado_preliminar":
                require(n[k]["rentabilidades"][p]["status"]=="calculado_preliminar","Perda de cálculo "+k+" "+p)
    require(nq>=oq and all(nc[p]>=oc[p] for p in PERIODS),"Cobertura caiu")
    return {"data_referencia":new["data_referencia"],"cotas":nq,"calculos":dict(nc)}
def market(old,new):
    def stamp(x):
        raw=x["atualizado_em"]
        for fmt in ("%d/%m/%Y %H:%M:%S","%d/%m/%Y %H:%M"):
            try: return datetime.strptime(raw,fmt)
            except ValueError: pass
        raise ValueError("Horário de indicadores inválido")
    require(stamp(new)>=stamp(old),"Indicadores retrocederam")
    for k,fields in {"cdi":["valor","mensal","acum_12m"],"selic_meta":["valor"],"ipca":["ultimo_mes","acum_12m"]}.items():
        for f in fields: number(new["cards"][k][f])
    require(all(k in new["cards"] for k in old["cards"]),"Cartões de indicadores ausentes")
    require(all(k in new for k in old),"Seções de indicadores ausentes")
    return {"atualizado_em":new["atualizado_em"]}
def main():
    p=argparse.ArgumentParser()
    p.add_argument("mode",choices=["snapshot","market"])
    p.add_argument("old");p.add_argument("new");p.add_argument("--asset")
    a=p.parse_args()
    old,new=read(a.old),read(a.new)
    if a.mode=="market": result=market(old,new)
    else: result=approve(old,new,hashlib.sha256(Path(a.asset).read_bytes()).hexdigest())
    print(json.dumps(result,ensure_ascii=False))
if __name__=="__main__":main()
