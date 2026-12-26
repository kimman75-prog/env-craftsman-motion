"""playwright 없이 창 없는 크롬을 원격 디버깅 포트로 조종한다(표준 라이브러리만).
사용자의 크롬과 섞이지 않게 임시 user-data-dir 을 쓰고, 여기서 띄운 프로세스만 끝낸다."""
import base64, json, os, shutil, socket, struct, subprocess, tempfile, time, urllib.request

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'


class Chrome:
    def __init__(self, width=1280, height=720, touch=False):
        self.dir = tempfile.mkdtemp(prefix='cdp_')
        self.proc = subprocess.Popen([CHROME, '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + self.dir,
                                      '--no-first-run', '--mute-audio', '--allow-file-access-from-files', '--hide-scrollbars', 'about:blank'],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        pf = os.path.join(self.dir, 'DevToolsActivePort')
        for _ in range(200):
            if os.path.exists(pf) and open(pf).read().strip():
                break
            time.sleep(.05)
        port = int(open(pf).read().split()[0])
        tabs = json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port))
        ws = [t for t in tabs if t['type'] == 'page'][0]['webSocketDebuggerUrl']
        path = ws.split(str(port), 1)[1]
        self.s = socket.create_connection(('127.0.0.1', port))
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall(('GET %s HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                        'Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n' % (path, port, key)).encode())
        self.buf = b''
        while b'\r\n\r\n' not in self.buf:
            self.buf += self.s.recv(4096)
        self.buf = self.buf.split(b'\r\n\r\n', 1)[1]
        self.n = 0
        self.errors = []
        self.touch = touch
        self.cmd('Page.enable'); self.cmd('Runtime.enable'); self.cmd('Log.enable')
        self.size(width, height, touch)

    def _read(self, k):
        while len(self.buf) < k:
            d = self.s.recv(1 << 20)
            if not d:
                raise RuntimeError('closed')
            self.buf += d
        out, self.buf = self.buf[:k], self.buf[k:]
        return out

    def _recv(self):
        data = b''
        while True:
            h = self._read(2)
            fin, ln = h[0] & 0x80, h[1] & 0x7f
            if ln == 126:
                ln = struct.unpack('>H', self._read(2))[0]
            elif ln == 127:
                ln = struct.unpack('>Q', self._read(8))[0]
            data += self._read(ln)
            if fin:
                return json.loads(data)

    def cmd(self, method, **params):
        self.n += 1
        p = json.dumps({'id': self.n, 'method': method, 'params': params}).encode()
        mask = os.urandom(4)
        L = len(p)
        head = bytes([0x81]) + (bytes([0x80 | L]) if L < 126 else bytes([0x80 | 126]) + struct.pack('>H', L) if L < 65536
                                else bytes([0x80 | 127]) + struct.pack('>Q', L))
        self.s.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(p)))
        while True:
            m = self._recv()
            if m.get('id') == self.n:
                if 'error' in m:
                    raise RuntimeError(method + ': ' + json.dumps(m['error']))
                return m.get('result', {})
            self._event(m)

    def _event(self, m):
        k, p = m.get('method'), m.get('params', {})
        if k == 'Runtime.exceptionThrown':
            d = p['exceptionDetails']
            self.errors.append(d.get('exception', {}).get('description') or d.get('text'))
        elif k == 'Runtime.consoleAPICalled' and p['type'] == 'error':
            self.errors.append(' '.join(str(a.get('value') or a.get('description')) for a in p['args']))
        elif k == 'Log.entryAdded' and p['entry']['level'] == 'error':
            u = p['entry'].get('url', '')
            if 'fonts.g' not in u:
                self.errors.append(p['entry']['text'] + ' ' + u)

    def size(self, w, h, touch=False):
        self.touch = touch
        self.cmd('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=1, mobile=touch)
        self.cmd('Emulation.setTouchEmulationEnabled', enabled=touch)

    def js(self, expr):
        r = self.cmd('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description'))
        return r['result'].get('value')

    def goto(self, url, ready='document.readyState==="complete"'):
        self.cmd('Page.navigate', url=url)
        time.sleep(.3)
        self.wait(ready)

    def wait(self, expr, timeout=30):
        end = time.time() + timeout
        while time.time() < end:
            try:
                v = self.js(expr)
                if v:
                    return v
            except RuntimeError:
                pass
            time.sleep(.03)
        raise TimeoutError(expr)

    def shot(self, path):
        r = self.cmd('Page.captureScreenshot', format='png')
        open(path, 'wb').write(base64.b64decode(r['data']))

    # ── 실제 입력(마우스 · 터치)
    def down(self, x, y):
        if self.touch:
            self.cmd('Input.dispatchTouchEvent', type='touchStart', touchPoints=[{'x': x, 'y': y}])
        else:
            self.cmd('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y)
            self.cmd('Input.dispatchMouseEvent', type='mousePressed', x=x, y=y, button='left', buttons=1, clickCount=1)

    def move(self, x, y):
        if self.touch:
            self.cmd('Input.dispatchTouchEvent', type='touchMove', touchPoints=[{'x': x, 'y': y}])
        else:
            self.cmd('Input.dispatchMouseEvent', type='mouseMoved', x=x, y=y, button='left', buttons=1)

    def up(self, x, y):
        if self.touch:
            self.cmd('Input.dispatchTouchEvent', type='touchEnd', touchPoints=[])
        else:
            self.cmd('Input.dispatchMouseEvent', type='mouseReleased', x=x, y=y, button='left', buttons=0, clickCount=1)

    def center(self, sel):
        r = self.js('(function(){var e=document.querySelector(%s);if(!e)return null;e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]})()' % json.dumps(sel))
        if not r or not r[2]:
            raise RuntimeError('not visible: ' + sel)
        return r

    def click(self, sel):
        x, y = self.center(sel)[:2]
        self.down(x, y); self.up(x, y)

    def drag(self, x0, y0, x1, y1, steps=12):
        self.down(x0, y0)
        for i in range(1, steps + 1):
            self.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)
        self.up(x1, y1)

    def close(self):
        self.proc.terminate()
        try:
            self.proc.wait(10)
        except subprocess.TimeoutExpired:
            self.proc.kill()
        shutil.rmtree(self.dir, ignore_errors=True)
