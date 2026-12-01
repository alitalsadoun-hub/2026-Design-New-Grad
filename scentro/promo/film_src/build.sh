set -e
fps=30
scene_img(){ # $1 jpg  $2 dur  $3 out
 ffmpeg -y -loglevel error -framerate $fps -loop 1 -t $2 -i $1 -framerate $fps -loop 1 -t $2 -i mask.png -framerate $fps -loop 1 -t $2 -i bg.png -filter_complex "[0:v]zoompan=z='1.0+0.0007*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1080:fps=$fps,format=rgba[z2];[1:v]format=gray[mk];[z2][mk]alphamerge[im];[2:v]format=rgba[b];[b][im]overlay=0:480:shortest=1,format=yuv420p,setsar=1[v]" -map "[v]" -c:v libx264 -crf 16 -preset medium -t $2 $3
}
scene_img p27.jpg 4.3 s0.mp4
scene_img p42.jpg 3.6 s1.mp4
scene_img p47.jpg 3.6 s2.mp4
ffmpeg -y -loglevel error -framerate $fps -loop 1 -t 4.3 -i phone_scene.png -vf "zoompan=z='1.0+0.0002*on':x='iw/2-(iw/zoom/2)':y='ih*0.55-(ih/zoom)*0.5':d=1:s=1080x1920:fps=$fps,format=yuv420p,setsar=1" -c:v libx264 -crf 16 -t 4.3 s3.mp4
ffmpeg -y -loglevel error -framerate $fps -loop 1 -t 6.9 -i endA.png -vf "zoompan=z='1.0+0.0004*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=$fps,format=yuv420p,setsar=1" -c:v libx264 -crf 16 -t 6.9 s4.mp4
# crossfades
ffmpeg -y -loglevel error -i s0.mp4 -i s1.mp4 -i s2.mp4 -i s3.mp4 -i s4.mp4 -filter_complex "[0][1]xfade=transition=fade:duration=0.5:offset=3.8[a];[a][2]xfade=transition=fade:duration=0.5:offset=6.9[b];[b][3]xfade=transition=fade:duration=0.5:offset=10.0[c];[c][4]xfade=transition=fade:duration=0.5:offset=13.8[d]" -map "[d]" -c:v libx264 -crf 16 -pix_fmt yuv420p base.mp4
# text overlays with fades + audio
ffmpeg -y -loglevel error -i base.mp4 \
 -framerate $fps -loop 1 -t 21 -i tA.png -framerate $fps -loop 1 -t 21 -i tB.png -framerate $fps -loop 1 -t 21 -i tC.png -framerate $fps -loop 1 -t 21 -i tD.png -framerate $fps -loop 1 -t 21 -i endB.png \
 -i v1.mp3 -i v2.mp3 -i v3.mp3 -i v4.mp3 -i v5.mp3 -i v6.mp3 \
 -filter_complex "\
[1:v]format=rgba,fade=t=in:st=0.5:d=0.6:alpha=1,fade=t=out:st=3.5:d=0.4:alpha=1[ta];\
[2:v]format=rgba,fade=t=in:st=4.3:d=0.6:alpha=1,fade=t=out:st=6.4:d=0.4:alpha=1[tb];\
[3:v]format=rgba,fade=t=in:st=7.2:d=0.6:alpha=1,fade=t=out:st=9.6:d=0.4:alpha=1[tc];\
[4:v]format=rgba,fade=t=in:st=10.4:d=0.6:alpha=1,fade=t=out:st=13.3:d=0.4:alpha=1[td];\
[5:v]format=rgba,fade=t=in:st=17.9:d=0.7:alpha=1[te];\
[0:v][ta]overlay=0:0:shortest=1[o1];[o1][tb]overlay=0:0:shortest=1[o2];[o2][tc]overlay=0:0:shortest=1[o3];[o3][td]overlay=0:0:shortest=1[o4];[o4][te]overlay=0:0:shortest=1,format=yuv420p[v];\
[6:a]adelay=600|600[a1];[7:a]adelay=4200|4200[a2];[8:a]adelay=7300|7300[a3];[9:a]adelay=10500|10500[a4];[10:a]adelay=14300|14300[a5];[11:a]adelay=18000|18000[a6];\
[a1][a2][a3][a4][a5][a6]amix=inputs=6:normalize=0,volume=1.3,alimiter=limit=0.92[aout]" \
 -map "[v]" -map "[aout]" -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 192k -movflags +faststart -t 20.7 film.mp4
ffprobe -v error -show_entries stream=codec_type,duration -of csv=p=0 film.mp4
