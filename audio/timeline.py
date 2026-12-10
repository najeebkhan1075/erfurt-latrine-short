# Erfurt Latrine Disaster picture/sound timeline. DUR is measured voice.wav.
import json, os, wave
FPS=30
_HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(_HERE)
VOICE=os.path.join(ROOT,"voice","voice.wav")
def _voice_dur():
    with wave.open(VOICE,"rb") as w: return w.getnframes()/w.getframerate()
DUR=_voice_dur(); TOTAL=int(round(DUR*FPS)); fr=lambda f:f/FPS
WORDS=json.load(open(os.path.join(ROOT,"voice","words.json"),encoding="utf-8"))
def word_start(word,occurrence=0):
    return float([w for w in WORDS if w["word"]==word][occurrence]["start"])
def word_end(word,occurrence=0):
    return float([w for w in WORDS if w["word"]==word][occurrence]["end"])
SENT={0:0.0,1:4.545,2:10.301,3:15.083,4:19.523,5:23.646,6:26.769,7:28.812,8:30.354,9:32.476,10:36.073,11:39.222,12:41.607,13:45.546,14:48.326,15:50.053,16:52.017,17:55.93,18:58.262,19:61.016,20:62.796}
HOOK_END=SENT[1]; SETTING_END=SENT[2]; HOOP=SENT[2]; SLIP=20.927
BURST=SENT[9]; BURST_SENT=SENT[10]; BLAST=44.388; WALL=SENT[16]
GALLONS=SENT[10]; WAVE=SENT[11]; TEA=SENT[3]; WAKE=SENT[18]; SNAP=24.578
DIED2=SENT[19]; LUCKILY=SENT[9]; UNLUCKY=SENT[10]; VAT=SENT[13]; HOOPS=SENT[13]
STRAIN=47.765; BALLOON=SENT[17]; POP=59.859; AFTER=SENT[16]; CENTURY=SENT[19]
THEATRE=SENT[19]; STILL=SENT[19]; END=DUR
QUAKE=24.578  # floor collapsed: music dead stop through tragedy line
DROPOUT_START=QUAKE; RETURN=SENT[9]; CRASH=SNAP; BOWL_ANALOGY=SENT[13]; LAKE=SENT[19]
SECTIONS=[("hook",0.0,HOOK_END),("setting",HOOK_END,SETTING_END),("action",SETTING_END,QUAKE),("dropout",QUAKE,RETURN),("return",RETURN,BOWL_ANALOGY),("bowl",BOWL_ANALOGY,AFTER),("consequence",AFTER,LAKE),("callback",LAKE,DUR)]
def words(path): return json.load(open(path,encoding="utf-8"))
