# python lauf.py [GRUPPE [name…]]: mischt die Klänge, macht sie so laut wie im Rezept und schreibt sie nach public/sounds/GRUPPE/
import sys, os, importlib, glob, re, subprocess
from multiprocessing import Pool
import rezept; from klang import *; from rezept import *
GRUPPEN = ["welt", "figur", "krach", "geheim", "musik", "film"]
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "sounds")
LEISER = r"(explosion|tief|lade|donner|hammer-donner|feuerwerk.*|platsch|rakete|wind|feuer|film-.*|portal.*|totem|heil|stufe|schnarch|gaehn|wiederkehr|strom|eimer-.*)$"      # Rauschen braucht viel Platz, da hört man weniger Bit nicht
def eins(auftrag):
    g, name = auftrag; fn, ziel, stereo, schleife = rezept.ALLE[name]; zeilen = []
    for a in glob.glob(f"{ZIEL}/{g}/{name}-[0-9]*.mp3"): os.remove(a)
    for i, x in enumerate(fn()):
        x = st(x) if stereo else mono(x)
        y = np.clip(x*db(ziel-laut(x)), -.95, .95) if schleife else fertig(blend(stutz(x,-45,-60),0,.012), ziel)
        assert np.isfinite(y).all(), name
        subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac",str(y.ndim if y.ndim==1 else 2),"-i","-","-map_metadata","-1","-id3v2_version","0","-write_id3v1","0","-fflags","+bitexact","-flags:a","+bitexact",
            "-c:a","libmp3lame","-q:a","7" if re.match(LEISER,name) else "6",f"{ZIEL}/{g}/{name}-{i+1}.mp3"], input=y.astype(np.float32).tobytes(), check=True)
        zeilen.append(f"{len(y)/SR:.2f}s")
    return f"{g}/{name} {ziel} LU " + " ".join(zeilen)
if __name__ == "__main__":
    wahl = sys.argv[1:2] or GRUPPEN; liste = []
    for g in wahl:
        vorher = set(rezept.ALLE); importlib.import_module("r_"+g); os.makedirs(f"{ZIEL}/{g}", exist_ok=True)
        liste += [(g, n) for n in rezept.ALLE if n not in vorher and (not sys.argv[2:] or n in sys.argv[2:])]
    with Pool() as p:
        for z_ in p.imap(eins, liste): print(z_, flush=True)
