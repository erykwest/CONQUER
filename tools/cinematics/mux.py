import bpy, os, sys
from pathlib import Path
w=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else Path(__file__).parent.resolve() / 'output'
s=bpy.context.scene
s.frame_start=1
s.frame_end=576
r=s.render
r.resolution_x=1920
r.resolution_y=1080
r.resolution_percentage=100
r.fps=24
r.fps_base=1.0
r.image_settings.file_format='FFMPEG'
r.ffmpeg.format='MPEG4'
r.ffmpeg.codec='H264'
r.ffmpeg.constant_rate_factor='HIGH'
r.ffmpeg.ffmpeg_preset='GOOD'
r.ffmpeg.gopsize=24
r.ffmpeg.audio_codec='AAC'
r.ffmpeg.audio_bitrate=224
r.ffmpeg.audio_channels='STEREO'
r.ffmpeg.audio_mixrate=48000
r.use_sequencer=True
r.use_file_extension=True
r.filepath=str(w/'CONQUER_Teaser_v2.mp4')
s.view_settings.view_transform='Standard'
s.view_settings.look='None'
s.view_settings.exposure=0
s.view_settings.gamma=1
s.sequencer_colorspace_settings.name='sRGB'
seq=s.sequence_editor_create()
tracks=seq.strips if hasattr(seq,'strips') else seq.sequences
fil=sorted((w/'frames').glob('v*.jpg'))
assert len(fil)==576
video=tracks.new_image('CONQUER',str(fil[0]),channel=1,frame_start=1)
for f in fil[1:]:
    video.elements.append(f.name)
video.frame_final_duration=576
audio=tracks.new_sound('CONQUER stereo',str(w/'soundtrack.wav'),channel=2,frame_start=1)
print('A/V',video.frame_final_duration, len(video.elements),audio.frame_final_duration,flush=True)
bpy.ops.render.render(animation=True)
print('MOVIE COMPLETE',flush=True)
