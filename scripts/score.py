"""Render the instrumental AFOW score. Optional production tool: NumPy, SciPy, FFmpeg."""
import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 32000
TAU = 2 * np.pi
OUT = Path(__file__).resolve().parents[1] / 'public' / 'audio'
# D minor. Each row voices a bass, fifth and three upper strings.
CHORDS = {
    'd': (38, 45, 53, 57, 64), 'b': (34, 41, 53, 57, 62),
    'f': (29, 36, 48, 57, 60), 'c': (36, 43, 52, 55, 62),
    'g': (31, 38, 50, 58, 65), 'a': (33, 40, 52, 57, 61),
    'e': (36, 43, 51, 55, 62), 's': (38, 45, 52, 55, 62),
}
# Bar progression, eight-bar melody (offset in beats, pitch, duration), pulse density.
PIECES = [
 ('embers', 84, 'ddbbffccddbbggaaddbbffccggbbasdd',
  [(0,69,3),(3.5,72,.5),(4,74,4),(9,77,2),(11,76,1),(12,72,3),(16,69,3),(19,65,1),(20,67,2.6),(23,64,1),(24,62,6)], 1),
 ('meridian', 96, 'dsbcdfgcdbfcdsgabfgcdsbcggbbasdd',
  [(0,62,2),(2.75,69,1),(4,67,2),(7,64,.5),(8,65,3),(12,60,2),(15,62,1),(16,69,3),(19,72,1),(20,74,4),(25,72,2),(28,67,3)], 2),
 ('contact', 120, 'dddeddbgdddeddaaddbbggceddgeddaa',
  [(0,50,1),(1.5,50,.5),(3,57,1),(4,55,2),(7,53,.6),(8,50,1),(10,57,1),(11.5,62,1.5),(14,63,2),(16,62,4),(22,60,2),(24,55,2),(26,57,4)], 3),
 ('blackout', 80, 'dsbegeaadseebbgaeeddbbgcaassdeaa',
  [(0,74,3),(4,75,2),(8,69,2),(12,67,3),(18,63,2),(21,62,4),(27,61,3)], 1),
 ('dawn', 76, 'bbfcddscbbfcggcabbdcffccggbbasdd',
  [(0,65,3),(3,67,1),(4,69,5),(10,72,2),(12,76,3),(16,74,3),(19,69,1),(20,67,2),(22,65,1),(24,64,4),(28,62,4)], 0),
]

def render(name, bpm, progression, melody, drive):
    rng = np.random.default_rng(bpm)
    beat = 60 / bpm
    size = round(beat * RATE * 4 * len(progression))
    mix = np.zeros((2, size + RATE * 12), dtype=np.float32)
    def put(pos, signal, pan=0):
        start = round(pos * beat * RATE)
        for i in range(2):
            mix[i, start:start+len(signal)] += signal * np.sqrt((1 + (2*i-1)*pan)/2)
    def note(pos, midi, beats, vol, voice, pan=0):
        length = beats * beat
        attack, release = {'strings':(.46,1.35),'bell':(.009,1.2),'ost':(.018,.17),
                           'brass':(.17,.68),'bass':(.026,.24)}[voice]
        t = np.arange(round(RATE*(length+release)))/RATE
        hz = 440 * 2**((midi-69)/12)
        phase = TAU*hz*t
        env = np.minimum(t/attack,1)*np.clip(1-(t-length)/release,0,1)**2
        if voice in ('strings','brass'):
            wave = 0
            for cents in (-7,-3,2,6):
                angle = phase*2**(cents/1200)+rng.random()*TAU+0.18*np.sin(TAU*t*rng.uniform(3,5))
                wave += sum(np.sin(i*angle)/i**1.45 for i in range(1,7))*.34
            env *= .73+.27*np.sin(np.pi*t/max(.25,length))
        elif voice=='bell':
            wave = np.sin(phase+1.6*np.exp(-t*5)*np.sin(phase*2.01))+.32*np.sin(phase*2.003)
            env *= np.exp(-t*1.8)
        else:
            wave = np.sin(phase)+.29*np.sin(phase*2)+.12*np.sin(phase*3.001)
            if voice=='ost':
                env *= np.exp(-t*5.6)
                wave += .44*np.sin(phase*4)*np.exp(-t*12)
        put(pos, wave*env*vol, pan)

    def noise(seconds, cutoff, high=False):
        data = rng.standard_normal(round(RATE*seconds))
        return sosfilt(butter(2,cutoff,fs=RATE,btype='high' if high else 'low',output='sos'),data)
    t = np.arange(RATE)/RATE
    kick = np.sin(TAU*(49*t-2.6*np.exp(-t*43))) * np.exp(-t*7)
    snare = (.68*noise(1,3900)+.25*np.sin(TAU*184*t))*np.exp(-t*13)
    for bar, key in enumerate(progression):
        start = bar*4
        chord = CHORDS[key]
        section = bar//8
        for i,m in enumerate(chord):
            note(start+i*.024,m,3.96,[.16,.10,.095,.09,.071][i],'strings', [0,-.35,.48,-.65,.67][i])
        if bar%8==7:
            swell = noise(2,1400)
            put(start, swell*np.linspace(0,1,len(swell))**3*.115)
        pulse = drive if section in (1,2) or drive==3 else max(0,drive-1)
        if pulse:
            for k in range(8):
                if k%2 and pulse==1: continue
                note(start+k/2,chord[0]+(12 if k in (3,7) else 0),.41,.28 if k%2==0 else .15,'bass')
            for offset in ([0,1.5,2,3.5] if pulse==3 else [0,2.5] if pulse==2 else [0]):
                put(start+offset,kick*.40)
            if pulse>=2:
                for offset in ([1,3] if pulse==3 else [3]): put(start+offset,snare*.21)
                for k in range(8):
                    put(start+k/2,noise(1,7200,True)*np.exp(-t*40)*(.043 if k%2 else .019),.45*(-1)**k)
        pattern = [1,2,3,2,4,3,2,3] if bar%2==0 else [1,3,2,4,3,2,4,2]
        for k,i in enumerate(pattern):
            if drive<2 and k not in (0,3,6): continue
            if section==3 and bar%8>=4 and k%2: continue
            note(start+k*.5,chord[i]+12,.44,.106 if k%2==0 else .067,'ost' if drive else 'bell', (-1)**k*.56)
        if bar%4==0: put(start,noise(1,800)*np.exp(-t*3)*.25)
    for s in range(4):
        for j,(pos,pitch,length) in enumerate(melody):
            if s==0 and j%2==1: continue
            voice = 'brass' if s in (1,2) or drive==3 else 'bell'
            note(s*32+pos,pitch,length,.19,voice,-.13)
            if s==2: note(s*32+pos,pitch-12,length,.125,'strings',.2)
            if voice=='bell' or s==2:
                note(s*32+pos+.75,pitch,min(length,.7),.072,'bell',.65)
    # Wrap releases and reflections into the downbeat for continuous looping.
    mix[:,:RATE*12] += mix[:,size:]
    audio = mix[:,:size].copy()
    for c in range(2):
        impulse = noise(3,4500)*np.exp(-np.arange(RATE*3)/(RATE*.62))
        impulse[:550] = 0
        impulse *= .33/np.linalg.norm(impulse)
        tail = fftconvolve(audio[c],impulse)
        audio[c] += tail[:size]
        audio[c,:len(tail)-size] += tail[size:]
        audio[c] += np.roll(mix[1-c,:size], round(.75*beat*RATE))*.13
    audio = np.tanh(audio*.16/np.std(audio))*.89
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(RATE),'-i','-',
                    '-b:a','128k','-metadata','title='+name.title(),str(OUT/(name+'.mp3'))],
                    input=audio.T.astype('<f4').tobytes(),check=True)
    print(name,size/RATE,flush=True)

if __name__ == '__main__':
    for piece in PIECES: render(*piece)
