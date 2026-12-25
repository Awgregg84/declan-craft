# does for real what rec.mjs wrote down: OpenGL ES 3 on the processor (Mesa), no window, no browser. play.py <prefix> <w> <h>
import ctypes as C, json, os, sys, time
from PIL import Image
prefix, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
egl, gl = C.CDLL('libEGL.so.1'), C.CDLL('libGLESv2.so.2'); P = C.c_void_p
for n, a in dict(eglGetDisplay=[P], eglInitialize=[P, P, P], eglBindAPI=[C.c_uint], eglChooseConfig=[P, P, P, C.c_int, P], eglCreatePbufferSurface=[P, P, P], eglCreateContext=[P, P, P, P], eglMakeCurrent=[P, P, P, P]).items(): f = getattr(egl, n); f.argtypes = a; f.restype = P if n in ('eglGetDisplay', 'eglCreatePbufferSurface', 'eglCreateContext') else C.c_int
ints = lambda *a: (C.c_int * len(a))(*a)
d = egl.eglGetDisplay(None); assert egl.eglInitialize(d, None, None); egl.eglBindAPI(0x30A0); cfg, num = P(), C.c_int(); assert egl.eglChooseConfig(d, ints(0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, 0x3038), C.byref(cfg), 1, C.byref(num)) and num.value
s = egl.eglCreatePbufferSurface(d, cfg, ints(0x3057, W, 0x3056, H, 0x3038)); c = egl.eglCreateContext(d, cfg, None, ints(0x3098, 3, 0x3038)); assert egl.eglMakeCurrent(d, s, s, c)
gl.glGetString.restype = C.c_char_p; print(gl.glGetString(0x1F01).decode(), '|', gl.glGetString(0x1F02).decode()[:40])
data = open(prefix + '.bin', 'rb').read(); base = C.create_string_buffer(data, len(data) + 8); addr = C.addressof(base); tab = {}; kinds = {}
FLO = {'uniform1f': 1, 'uniform2f': 1, 'uniform3f': 1, 'uniform4f': 1, 'clearColor': 0, 'polygonOffset': 0, 'lineWidth': 0, 'blendColor': 0, 'clearDepthf': 0}
def arg(a):
    if a is None: return 0
    if isinstance(a, dict):
        if 'o' in a: return tab[a['o']]
        if 'b' in a: return P(addr + a['b'][0])
    if isinstance(a, float) and a == int(a): a = int(a)
    return C.c_uint(a) if isinstance(a, int) and a > 0x7fffffff else a
def log(o, what):
    ok, n = C.c_int(), C.c_int(); (gl.glGetShaderiv if what == 's' else gl.glGetProgramiv)(o, 0x8B81 if what == 's' else 0x8B82, C.byref(ok))
    if not ok.value: b = C.create_string_buffer(4000); (gl.glGetShaderInfoLog if what == 's' else gl.glGetProgramInfoLog)(o, 4000, None, b); print('REFUSED', what, b.value.decode()[:1500])
px = (C.c_ubyte * (W * H * 4))(); marks = []; t0 = time.time(); bad = set(); last = None
def mark(n):
    global last; gl.glFinish(); t = time.process_time()   # (work done, not time gone by: others use this machine too)
    if last: marks.append((last[0], (t - last[1]) * 1000))
    last = (n, t)
for line in open(prefix + '.gl'):
    a = json.loads(line); n, a = a[0], a[1:]
    if n == 'MARK': mark(a[0]); continue
    if n == 'SNAP':
        mark('-'); w, h = (a[1], a[2]) if len(a) > 2 else (W, H); w = min(w, W); h = min(h, H); gl.glBindFramebuffer(0x8D40, 0); gl.glReadPixels(0, 0, w, h, 0x1908, 0x1401, px); im = Image.frombuffer('RGBA', (w, h), px, 'raw', 'RGBA', 0, -1).convert('RGB'); im.save(a[0], **({'quality': 92} if a[0].endswith('.jpg') else {})); e = gl.glGetError(); 
        if e: print('error', hex(e), 'at', a[0])
        continue
    if n == 'getUniformLocation': tab[a[2]] = gl.glGetUniformLocation(tab[a[0]['o']], a[1].encode()); continue
    if n.startswith('create'):
        if n == 'createShader': tab[a[0]] = gl.glCreateShader(a[1])
        elif n == 'createProgram': tab[a[0]] = gl.glCreateProgram()
        else: i = C.c_uint(); getattr(gl, 'glGen' + n[6:] + 's')(1, C.byref(i)); tab[a[0]] = i.value
        continue
    if n.startswith('delete') and n not in ('deleteShader', 'deleteProgram'): getattr(gl, 'glDelete' + n[6:] + 's')(1, C.byref(C.c_uint(arg(a[0])))); continue
    if n == 'shaderSource': t = a[1].encode(); gl.glShaderSource(tab[a[0]['o']], 1, C.byref(C.c_char_p(t)), None); continue
    if n == 'bufferSize': gl.glBufferData(a[0], C.c_ssize_t(a[1]), None, a[2]); continue
    if n == 'bufferData': gl.glBufferData(a[0], C.c_ssize_t(a[1]['b'][1]), arg(a[1]), a[2]); continue
    if n == 'bufferSubData': gl.glBufferSubData(a[0], C.c_ssize_t(a[1]), C.c_ssize_t(a[2]['b'][1]), arg(a[2])); continue
    if n == 'drawBuffers': l = a[0]['l']; gl.glDrawBuffers(len(l), (C.c_uint * len(l))(*l)); continue
    if n.startswith('uniformMatrix'): k = int(n[13]) ** 2; gl.__getattr__('glU' + n[1:])(arg(a[0]), a[2]['b'][1] // 4 // k, a[1], arg(a[2])); continue
    if n.startswith('uniform') and n.endswith('v'): gl.__getattr__('glU' + n[1:])(arg(a[0]), a[1]['b'][1] // 4 // int(n[7]), arg(a[1])); continue
    f = getattr(gl, 'gl' + n[0].upper() + n[1:], None)
    if f is None: 
        if n not in bad: bad.add(n); print('no', n)
        continue
    if n in FLO: f(*[arg(x) if i < FLO[n] else C.c_float(x) for i, x in enumerate(a)])
    elif n in ('vertexAttribPointer', 'vertexAttribIPointer', 'drawElements'): f(*[arg(x) for x in a[:-1]], P(a[-1] or 0))
    elif n == 'drawElementsInstanced': f(*[arg(x) for x in a[:3]], P(a[3] or 0), a[4])
    else: f(*[arg(x) for x in a])
    if n == 'compileShader': log(tab[a[0]['o']], 's')
    if n == 'linkProgram': log(tab[a[0]['o']], 'p')
mark('end'); e = gl.glGetError(); print('error at the end', hex(e), ' %.1f s' % (time.time() - t0)); print(' '.join('%s %.0f' % m for m in marks if m[0] != '-'))
