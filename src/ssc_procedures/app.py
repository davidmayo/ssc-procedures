from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles


PACKAGE_DIR = Path(__file__).parent
STATIC_DIR = PACKAGE_DIR / "static"

app = FastAPI(title="Procedures UI Concept", docs_url=None, redoc_url=None)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/", include_in_schema=False)
def index() -> RedirectResponse:
    return RedirectResponse("/procedures")


@app.get("/constructor", include_in_schema=False)
def legacy_constructor() -> RedirectResponse:
    return RedirectResponse("/procedures/edit/install-foobar-update")


@app.get("/procedures", include_in_schema=False)
def procedures() -> FileResponse:
    return FileResponse(STATIC_DIR / "procedures.html")


@app.get("/procedures/edit/{procedure_id}", include_in_schema=False)
def constructor(procedure_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "constructor.html")


@app.get("/procedures/view/{procedure_id}", include_in_schema=False)
def procedure_view(procedure_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "procedure-view.html")


@app.get("/executor", include_in_schema=False)
def legacy_executor() -> RedirectResponse:
    return RedirectResponse("/runs/execute/install-foobar-update/ops-2026-0814")


@app.get("/runs", include_in_schema=False)
def runs() -> FileResponse:
    return FileResponse(STATIC_DIR / "runs.html")


@app.get("/runs/view/{procedure_id}/{run_id}", include_in_schema=False)
def view_run(procedure_id: str, run_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "executor.html")


@app.get("/runs/execute/{procedure_id}/{run_id}", include_in_schema=False)
def executor(procedure_id: str, run_id: str) -> FileResponse:
    return FileResponse(STATIC_DIR / "executor.html")


@app.get("/runs/{procedure_id}/{run_id}", include_in_schema=False)
def legacy_run(procedure_id: str, run_id: str) -> RedirectResponse:
    return RedirectResponse(f"/runs/execute/{procedure_id}/{run_id}")


@app.get("/health", include_in_schema=False)
def health() -> dict[str, str]:
    return {"status": "ok"}
