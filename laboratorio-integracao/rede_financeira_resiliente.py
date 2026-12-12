"""Bounded retries of official financial sources. Never synthesize financial data."""
import functools, json, os, socket, ssl, time, http.client
from datetime import datetime,timezone
from urllib.error import HTTPError, URLError

TEMPORARY={408,429,500,502,503,504}
def transient(e):
    if isinstance(e,HTTPError):return e.code in TEMPORARY
    if isinstance(e,URLError):
        return not isinstance(e.reason,ssl.SSLCertVerificationError)
    return isinstance(e,(TimeoutError,ConnectionError,http.client.IncompleteRead))
def status(e):
    return {"erro":type(e).__name__,"http":e.code if isinstance(e,HTTPError) else None}
def log(source,attempt,state,error=None):
    record={"fonte":source,"tentativa":attempt,"estado":state,"em":datetime.now(timezone.utc).isoformat()}
    if error:record.update(status(error))
    line=json.dumps(record,ensure_ascii=False)
    print("FONTE "+line,flush=True)
    path=os.environ.get("FINANCIAL_SOURCE_LOG")
    if path:
        with open(path,"a",encoding="utf-8") as f:f.write(line+"\n")
def execute(fn,source,sleep=time.sleep,logger=log):
    for attempt in range(1,4):
        try:
            value=fn();logger(source,attempt,"sucesso");return value
        except (HTTPError,URLError,TimeoutError,ConnectionError,http.client.IncompleteRead) as e:
            retry=attempt<3 and transient(e)
            logger(source,attempt,"nova_tentativa" if retry else "falha",e)
            if not retry:raise
            sleep((3,10)[attempt-1])
def retry_source(source):
    def decorate(fn):
        @functools.wraps(fn)
        def wrapped(*args,**kwargs):
            return execute(lambda:fn(*args,**kwargs),source)
        return wrapped
    return decorate
def test():
    events=[];calls=[];waits=[]
    def logger(*args):events.append(args)
    def once():
        calls.append(1)
        if len(calls)<3:raise HTTPError("https://api.bcb.gov.br/",502,"teste",{},None)
        return "ok"
    assert execute(once,"BCB",waits.append,logger)=="ok"
    assert len(calls)==3 and waits==[3,10] and [x[2] for x in events]==["nova_tentativa","nova_tentativa","sucesso"]
    for err,total in [(HTTPError("https://dados.cvm.gov.br/",404,"teste",{},None),1),(HTTPError("https://api.bcb.gov.br/",503,"teste",{},None),3),(URLError(ssl.SSLCertVerificationError("teste")),1),(TimeoutError("teste"),3),(ValueError("dados invalidos"),1)]:
        calls.clear();waits.clear()
        def fail():
            calls.append(1);raise err
        try:execute(fail,"teste",waits.append,logger)
        except Exception as e:assert e is err
        else:raise AssertionError("falha absorvida")
        assert len(calls)==total
    print("Autotestes de resiliencia: OK",flush=True)
if __name__=="__main__":test()
