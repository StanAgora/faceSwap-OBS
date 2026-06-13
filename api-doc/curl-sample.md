Aquire
curl --location 'https://token.stantest.top/api/faceswap/acquire' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
--data '{
    "appid": "0779bc4c6a34491185feb0ff203eXXXX",
    "channel_id": "faceswap",
    "publish_uid": "7209",
    "instance_id": "stantest0112"
}'


Start
curl --location 'https://token.stantest.top/api/faceswap/resourceid/56cafde09a29426b86b4df96fce7ad78/start' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
--data '{
    "instance_id": "stantest0112",
    "maxIdleTime": 600,
    "app_id": "0779bc4c6a34491185feb0ff203eXXXX",
    "channel_id": "faceswap",
    "token": "",
    "publish_uid": "6002",
    "video_width": 1280,
    "video_height": 720,
    "video_fps": 30,
    "subscribe_video_uid": "7209",
    "subscribe_audio_uid": "7209",
    "publish_video": true,
    "publish_audio": false
}'



Query
curl --location 'https://token.stantest.top/api/faceswap/resourceid/56cafde09a29426b86b4df96fce7ad78/sid/7b292768c5b14b1bb8bc841a32343940/query' \
--header 'Content-Type: application/json' \
--data '{
    "app_id": "0779bc4c6a34491185feb0ff203eXXXX",
    "channel_id": "faceswap",
    "publish_uid": "6002",
    "instance_id": "stantest0112"
}'


Stop
curl --location 'https://token.stantest.top/api/faceswap/resourceid/56cafde09a29426b86b4df96fce7ad78/sid/7b292768c5b14b1bb8bc841a32343940/stop' \
--header 'Content-Type: application/json' \
--data '{
    "app_id": "0779bc4c6a34491185feb0ff203eXXXX",
    "channel_id": "faceswap",
    "publish_uid": "6002",
    "instance_id": "stantest0112"
}'


uploadSource
curl --location 'https://token.stantest.top/api/faceswap/resourceid/56cafde09a29426b86b4df96fce7ad78/sid/7b292768c5b14b1bb8bc841a32343940/source' \
--header 'Content-Type: multipart/form-data' \
--header 'Authorization: Bearer JRddPoPXVSgTeAVIj1PJdAtYolZFieRTa8i6TNPd8No' \
--form 'file=@"/Users/stanchan/Pictures/pym.jpeg"'