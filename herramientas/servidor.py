"""Servidor local de la academia: python herramientas/servidor.py [puerto]
Igual que «python -m http.server», pero aguanta varias páginas cargando a la vez sin rechazar conexiones.
Solo escucha en esta computadora (127.0.0.1)."""
import functools, pathlib, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Servidor(ThreadingHTTPServer):
    request_queue_size = 128   # el de Python trae 5: con dos páginas a la vez ya rechaza archivos
    daemon_threads = True


class Manejador(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"   # una conexión sirve para muchos archivos
    timeout = 30

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        if str(code) >= "400":
            super().log_request(code, size)


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    raiz = pathlib.Path(__file__).resolve().parent.parent
    print(f"Academia en http://127.0.0.1:{puerto}/academia.html", flush=True)
    Servidor(("127.0.0.1", puerto), functools.partial(Manejador, directory=str(raiz))).serve_forever()
