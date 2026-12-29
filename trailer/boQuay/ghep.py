import bpy,sys,os
thu,ra,n=sys.argv[sys.argv.index('--')+1:][:3]; n=int(n)
s=bpy.context.scene
s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage=1920,1080,100
s.render.fps,s.render.fps_base=60,1.0
s.frame_start,s.frame_end=1,n
s.view_settings.view_transform='Standard'; s.view_settings.look='None'
s.sequencer_colorspace_settings.name='sRGB'
ed=s.sequence_editor_create()
st=ed.strips
files=[f'{i:05d}.jpg' for i in range(n)]
assert all(os.path.exists(os.path.join(thu,f)) for f in files),'thieu khung hoac khong doc duoc thu muc'
k=st.new_image('phim',os.path.join(thu,files[0]),1,1)
for f in files[1:]: k.elements.append(f)
k.frame_final_duration=n
r=s.render; r.use_sequencer=True; r.use_compositing=False
i=r.image_settings
if hasattr(i,'media_type'): i.media_type='VIDEO'
i.file_format='FFMPEG'
f=r.ffmpeg; f.format='MPEG4'; f.codec='H264'; f.constant_rate_factor='HIGH'; f.ffmpeg_preset='GOOD'; f.gopsize=60; f.audio_codec='NONE'
r.filepath=ra; r.use_file_extension=False
bpy.ops.render.render(animation=True)
