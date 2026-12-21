"""Validacao de renumeracao recorrente de IDs, sem ampliar identidade ou escopo."""
import hashlib
import json
import re
from pathlib import Path

VOLATILE = ("id_registro_fundo", "id_registro_classe")

def compatible_proposal(value, expected):
    return (isinstance(value, dict) and isinstance(expected, dict)
            and value.keys() == expected.keys()
            and all(value[k] == expected[k] for k in expected if k not in VOLATILE)
            and all(isinstance(value.get(k), str) and re.fullmatch(r"[1-9][0-9]*", value[k]) for k in VOLATILE))

def confirmed_registration(source, rec, row, expected):
    """Require the revalidated reconciliation and its linked CVM register."""
    if not compatible_proposal(row.get("identidade_proposta"), expected):
        return False
    proposed = row["identidade_proposta"]
    if row.get("evidencia_revalidada") is not True:
        return False
    if not all(row.get(k) is False for k in ("homologado", "publicar", "aplicar")):
        return False
    try:
        source = Path(source)
        inputs = rec["sha256_entradas"]
        raw = (source / "auditoria.json").read_bytes()
        if hashlib.sha256(raw).hexdigest() != inputs["auditoria.json"]:
            return False
        if hashlib.sha256((source / "candidato.json").read_bytes()).hexdigest() != inputs["candidato.json"]:
            return False
        audit = json.loads(raw)
        if audit["sha256_cadastro_cvm"] != rec["sha256_cadastro_cvm"] or not all(audit.get(k) is False for k in ("homologado", "publicar", "aplicar")):
            return False
        cnpj = proposed["cnpj_financeiro"]
        rows = [r for r in audit["registros"] if r["codigo_siico"] == row["siico"] and r["cnpj_caixa"] == cnpj]
        if len(rows) != 1 or rows[0]["nome_caixa"] != row["nome"] or row["cnpj"] != cnpj or proposed["id_subclasse"] is not None:
            return False
        r = rows[0]
        if r.get("cnpj_compartilhado_caixa") is not False:
            return False
        funds = [f for f in r["fundos_cvm"] if f["CNPJ_Fundo"] == cnpj and f["Situacao"] == "Em Funcionamento Normal"]
        classes = [c for c in r["classes_cvm"] if c["CNPJ_Classe"] == cnpj and c["Situacao"] == "Em Funcionamento Normal"]
        return (len(funds) == len(classes) == 1
                and funds[0]["ID_Registro_Fundo"] == proposed["id_registro_fundo"]
                and funds[0]["Tipo_Fundo"] == proposed["tipo_fundo"]
                and classes[0]["ID_Registro_Fundo"] == proposed["id_registro_fundo"]
                and classes[0]["ID_Registro_Classe"] == proposed["id_registro_classe"]
                and classes[0]["Tipo_Classe"] == proposed["tipo_classe"])
    except (KeyError, TypeError, ValueError, OSError):
        return False

def selftest():
    # Exercicio apenas cadastral, sem cotas simuladas ou publicacao.
    import copy
    import tempfile
    expected = {"cnpj_financeiro": "00000000000001", "id_registro_fundo": "1", "id_registro_classe": "2",
                "id_subclasse": None, "tipo_fundo": "FI", "tipo_classe": "Classe"}
    proposed = dict(expected, id_registro_fundo="3", id_registro_classe="4")
    flags = dict(homologado=False, publicar=False, aplicar=False)
    row = {"siico": "0", "cnpj": expected["cnpj_financeiro"], "nome": "TESTE",
           "identidade_proposta": proposed, "evidencia_revalidada": True, **flags}
    fund = {"CNPJ_Fundo": row["cnpj"], "Situacao": "Em Funcionamento Normal", "ID_Registro_Fundo": "3", "Tipo_Fundo": "FI"}
    cls = {"CNPJ_Classe": row["cnpj"], "Situacao": "Em Funcionamento Normal", "ID_Registro_Fundo": "3",
           "ID_Registro_Classe": "4", "Tipo_Classe": "Classe"}
    record = {"codigo_siico": "0", "cnpj_caixa": row["cnpj"], "nome_caixa": row["nome"],
              "cnpj_compartilhado_caixa": False, "fundos_cvm": [fund], "classes_cvm": [cls]}
    audit = {"sha256_cadastro_cvm": "a"*64, "registros": [record], **flags}
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root/"candidato.json").write_bytes(b"{}")
        def write_audit(value):
            raw = json.dumps(value).encode()
            (root/"auditoria.json").write_bytes(raw)
            return {"sha256_cadastro_cvm": audit["sha256_cadastro_cvm"], "sha256_entradas": {
                "auditoria.json": hashlib.sha256(raw).hexdigest(), "candidato.json": hashlib.sha256(b"{}").hexdigest()}}
        rec = write_audit(audit)
        assert confirmed_registration(root, rec, row, expected)
        for k, v in (("cnpj_financeiro", "9"), ("id_subclasse", "other"), ("tipo_fundo", "FII"),
                     ("tipo_classe", "other"), ("id_registro_classe", "0"), ("id_registro_fundo", "x")):
            assert not compatible_proposal(dict(proposed, **{k:v}), expected)
        assert not compatible_proposal(dict(proposed, inesperado=True), expected)
        bad = copy.deepcopy(row); bad["identidade_proposta"]["id_registro_fundo"] = "5"
        assert not confirmed_registration(root, rec, bad, expected)
        assert not confirmed_registration(root, rec, dict(row, evidencia_revalidada=False), expected)
        assert not confirmed_registration(root, rec, dict(row, publicar=True), expected)
        bad_audit = copy.deepcopy(audit); bad_audit["registros"][0]["classes_cvm"].append(cls)
        assert not confirmed_registration(root, write_audit(bad_audit), row, expected)
        assert not confirmed_registration(root, rec, row, expected)  # hash anterior diverge.
    print("V935.1: testes de identidade, IDs, unicidade e evidencias aprovados")

if __name__ == "__main__":
    selftest()
