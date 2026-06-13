// create Agora clients
var client = AgoraRTC.createClient({
  mode: "live",
  codec: "h264"
});
var remoteUsers = {};
// Agora client options — appid is populated at startup from /api/config
var options = {
  appid: "",
  channel: null,
  uid: null,
  token: "",
  role: "audience",
  hostUid: "1",
  // host or audience
  audienceLatency: 2
};

// Face swap context (UID=2) — secrets populated at startup from /api/config
function createFaceSwapContext(uid) {
  return {
    options: {
      appid: "",
      channel: null,
      subscribeUid: "1",
      // publishUid is the Akool output UID in channel
      publishUid: uid,
      // audienceUid is the Agora-assigned UID for this audience client
      audienceUid: 0,
      token: "",
      role: "audience",
      audienceLatency: 2,
      resourceId: null,
      sessionId: null,
      instanceId: "faceswap_" + uid + "_" + Date.now(),
      apiToken: "",
      apiBaseUrl: ""
    },
    client: AgoraRTC.createClient({
      mode: "live",
      codec: "h264"
    }),
    users: {},
    selectors: {
      file: `#face-image-${uid}`,
      upload: `#upload-face-${uid}`,
      start: `#start-faceswap-${uid}`,
      stop: `#stop-faceswap-${uid}`,
      status: `#faceswap-status-${uid}`,
      list: `#faceswap-playerlist-${uid}`
    },
    handlers: null
  };
}

function ensureFaceSwapPlaceholder(ctx) {
  const container = $(ctx.selectors.list);
  if (container.find(".faceswap-placeholder").length === 0) {
    container.html('<div class="faceswap-placeholder">No video yet</div>');
  }
}

var faceSwapContexts = [createFaceSwapContext(2)];
var hostUidSyncTimer = null;
var selectedHostUid = "";
var hostPreviewState = {
  uid: null,
  videoTrack: null,
  isPlaying: false
};

var hostUidOptions = new Set();

function ensureHostUidOption(uid) {
  const select = $("#host-uid");
  const value = (uid || "").toString().trim();
  if (!select.length || !value) {
    return;
  }
  if (select.find(`option[value="${value}"]`).length === 0) {
    select.append(`<option value="${value}">${value}</option>`);
  }
  hostUidOptions.add(value);
}

function removeHostUidOption(uid) {
  const select = $("#host-uid");
  const value = (uid || "").toString().trim();
  if (!select.length || !value) {
    return;
  }
  const current = select.val();
  select.find(`option[value="${value}"]`).remove();
  hostUidOptions.delete(value);
  if (current === value) {
    const next = select.find("option[value!='']").first().val() || "";
    select.val(next);
    applyHostUidChange(next);
  }
}

function resetHostUidOptions() {
  hostUidOptions.clear();
  const select = $("#host-uid");
  if (select.length) {
    select.find("option[value!='']").remove();
    select.val("");
  }
}

function isFaceSwapPublishUid(uid) {
  const publishUid = faceSwapContexts[0] ? faceSwapContexts[0].options.publishUid : null;
  return publishUid && uid === publishUid;
}

function getFaceSwapCtx() {
  return faceSwapContexts[0];
}

function getRemoteUserByUid(uid) {
  const value = (uid || "").toString();
  if (remoteUsers[value]) {
    return remoteUsers[value];
  }
  if (client && client.remoteUsers) {
    return client.remoteUsers.find((user) => user && user.uid.toString() === value);
  }
  return null;
}

function clearHostPreview() {
  if (hostPreviewState.videoTrack) {
    hostPreviewState.videoTrack.stop();
  }
  hostPreviewState.uid = null;
  hostPreviewState.videoTrack = null;
  hostPreviewState.isPlaying = false;
  $("#host-preview-wrapper").hide();
  $("#host-preview-player").html("");
}

function renderHostPreview(uid) {
  const ctx = getFaceSwapCtx();
  if (!ctx) {
    return;
  }
  const list = $(ctx.selectors.list);
  list.find(".faceswap-placeholder").remove();
  if ($("#host-preview-wrapper").length === 0) {
    const player = $(`
      <div id="host-preview-wrapper" style="display: none;">
        <p class="player-name">host</p>
        <div id="host-preview-player" class="player"></div>
      </div>
    `);
    list.prepend(player);
  }
  $("#host-preview-wrapper .player-name").text(`host(${uid})`);
  $("#host-preview-wrapper").show();
}

async function playHostPreview(uid) {
  const value = (uid || "").toString().trim();
  if (!value || isFaceSwapPublishUid(value)) {
    return;
  }
  if (hostPreviewState.uid && hostPreviewState.uid.toString() === value && hostPreviewState.videoTrack && hostPreviewState.isPlaying) {
    renderHostPreview(value);
    return;
  }
  const user = getRemoteUserByUid(value);
  if (!user) {
    updateFaceSwapStatus(getFaceSwapCtx(), `Host UID ${value} not found in channel yet.`, "warning");
    return;
  }
  if (!user.videoTrack) {
    await client.subscribe(user, "video");
  }
  clearHostPreview();
  renderHostPreview(value);
  hostPreviewState.uid = value;
  hostPreviewState.videoTrack = user.videoTrack || null;
  if (hostPreviewState.videoTrack) {
    hostPreviewState.videoTrack.play("host-preview-player", { fit: "contain" });
    hostPreviewState.isPlaying = true;
  }
}

async function showHostPreviewIfSelected() {
  if (!selectedHostUid) {
    const ctx = getFaceSwapCtx();
    if (ctx) {
      ensureFaceSwapPlaceholder(ctx);
    }
    return;
  }
  await playHostPreview(selectedHostUid);
}

function syncHostUidOptionsFromRemoteUsers() {
  if (!client || !client.remoteUsers) {
    return;
  }
  client.remoteUsers.forEach((user) => {
    if (!user) {
      return;
    }
    const uid = user.uid;
    if (!isFaceSwapPublishUid(uid)) {
      ensureHostUidOption(uid);
    }
  });
}

function startHostUidSync() {
  if (hostUidSyncTimer) {
    return;
  }
  hostUidSyncTimer = setInterval(syncHostUidOptionsFromRemoteUsers, 2000);
}

function stopHostUidSync() {
  if (hostUidSyncTimer) {
    clearInterval(hostUidSyncTimer);
    hostUidSyncTimer = null;
  }
}

async function applyHostUidChange(nextUid) {
  const hostUid = (nextUid || "").toString().trim();
  if (!hostUid) {
    selectedHostUid = "";
    clearHostPreview();
    faceSwapContexts.forEach((ctx) => {
      ctx.options.subscribeUid = "";
      updateFaceSwapStatus(ctx, "Select a Host UID to subscribe.", "warning");
    });
    return;
  }
  selectedHostUid = hostUid;
  options.hostUid = hostUid;
  faceSwapContexts.forEach((ctx) => {
    ctx.options.subscribeUid = hostUid;
  });
  await showHostPreviewIfSelected();

  // If a face swap session is already running, restart it to apply the new UID.
  for (const ctx of faceSwapContexts) {
    if (ctx.options.resourceId && ctx.options.sessionId) {
      updateFaceSwapStatus(ctx, `Switching to host UID ${hostUid}...`, "info");
      try {
        await stopFaceSwapSession(ctx);
        const started = await startFaceSwapSession(ctx);
        if (started) {
          updateFaceSwapStatus(ctx, `Subscribed to host UID ${hostUid}`, "success");
        } else {
          updateFaceSwapStatus(ctx, `Failed to switch to host UID ${hostUid}`, "danger");
        }
      } catch (error) {
        updateFaceSwapStatus(ctx, `Failed to switch host UID: ${error.message}`, "danger");
      }
    } else {
      updateFaceSwapStatus(ctx, `Host UID set to ${hostUid}. Start Face Swap to apply.`, "info");
    }
  }
}

// the demo can auto join channel with params in url
$(async () => {
  // Load config from server before anything else
  try {
    const config = await fetch("/api/config").then(r => r.json());
    options.appid = config.agoraAppId;
    faceSwapContexts.forEach(ctx => {
      ctx.options.appid = config.agoraAppId;
      ctx.options.apiToken = config.apiToken;
      ctx.options.apiBaseUrl = config.apiBaseUrl;
    });
  } catch (e) {
    console.error("Failed to load config from server:", e);
  }

  var urlParams = new URL(location.href).searchParams;
  options.channel = urlParams.get("channel");
  const hostUidFromUrl = urlParams.get("host_uid");
  if (hostUidFromUrl) {
    ensureHostUidOption(hostUidFromUrl);
    options.hostUid = hostUidFromUrl;
    $("#host-uid").val(hostUidFromUrl);
  }
  if (options.channel) {
    $("#channel").val(options.channel);
    $("#join-form").submit();
  }
});
$("#host-uid").on("change", function () {
  const nextUid = $(this).val();
  ensureHostUidOption(nextUid);
  applyHostUidChange(nextUid);
});
$("#join-form").submit(async function (e) {
  e.preventDefault();
  $("#join").attr("disabled", true);

  try {
    options.channel = $("#channel").val();
    options.hostUid = ($("#host-uid").val() || "").trim();
    if (options.hostUid) {
      ensureHostUidOption(options.hostUid);
      faceSwapContexts.forEach((ctx) => {
        ctx.options.subscribeUid = options.hostUid;
      });
    } else {
      faceSwapContexts.forEach((ctx) => {
        ctx.options.subscribeUid = "";
      });
    }
    await join();
    $("#success-alert a").attr("href", `index.html?channel=${options.channel}`);
    $("#success-alert").css("display", "block");

    // Enable face swap buttons after main client joins
    faceSwapContexts.forEach((ctx) => {
      $(ctx.selectors.start).attr("disabled", false);
      if (options.hostUid) {
        updateFaceSwapStatus(ctx, "Channel joined! Click Start Face Swap to begin, then upload a face image.", "info");
      } else {
        updateFaceSwapStatus(ctx, "Channel joined! Select a Host UID, then click Start Face Swap.", "warning");
      }
    });
    if (options.hostUid) {
      selectedHostUid = options.hostUid;
      await showHostPreviewIfSelected();
    }
  } catch (error) {
    console.error('Join error:', error);
    alert(`Failed to join channel: ${error.message}`);
    $("#join").attr("disabled", false);
  } finally {
    $("#leave").attr("disabled", false);
  }
});
$("#leave").click(async function (e) {
  await leave();
  for (const ctx of faceSwapContexts) {
    await leaveFaceSwap(ctx);
    await stopFaceSwapSession(ctx);
    $(ctx.selectors.upload).attr("disabled", true);
    $(ctx.selectors.start).attr("disabled", true);
    $(ctx.selectors.stop).attr("disabled", true);
  }
});

// Update face swap status
function updateFaceSwapStatus(ctx, message, type = 'info') {
  const statusEl = $(ctx.selectors.status);
  statusEl.removeClass('alert-info alert-success alert-danger alert-warning');
  statusEl.addClass(`alert-${type}`);
  statusEl.html(`<small>${message}</small>`);
  statusEl.show();
}

function bindFaceSwapUI(ctx) {
  $(ctx.selectors.upload).click(async function () {
    const fileInput = $(ctx.selectors.file)[0];
    const file = fileInput && fileInput.files ? fileInput.files[0] : null;

    if (!file) {
      alert("Please select a face image file first.");
      return;
    }

    // Ensure faceSwap channel is set (use same channel as UID=1)
    ctx.options.channel = options.channel || $("#channel").val();

    updateFaceSwapStatus(ctx, "Uploading face image...", "info");
    $(this).prop("disabled", true);

    try {
      if (!ctx.options.resourceId || !ctx.options.sessionId) {
        updateFaceSwapStatus(ctx, "Face swap session not ready. Click Start Face Swap first.", "warning");
        return;
      }

      // Upload face image
      updateFaceSwapStatus(ctx, "Uploading face image to server...", "info");
      const uploaded = await uploadFaceImage(ctx, file);
      console.log("Upload face result:", {
        success: uploaded,
        resourceId: ctx.options.resourceId,
        sessionId: ctx.options.sessionId,
        fileName: file ? file.name : null,
        fileSize: file ? file.size : null
      });
      if (uploaded) {
        updateFaceSwapStatus(ctx, "Face image uploaded successfully! Ready to start face swap.", "success");
        $(ctx.selectors.start).attr("disabled", false);
      } else {
        updateFaceSwapStatus(ctx, "Failed to upload face image", "danger");
      }
    } catch (error) {
      console.error("Upload error:", error);
      updateFaceSwapStatus(ctx, `Upload error: ${error.message}`, "danger");
    } finally {
      $(this).prop("disabled", false);
    }
  });

  $(ctx.selectors.start).click(async function () {
    updateFaceSwapStatus(ctx, "Starting face swap client...", "info");
    $(this).prop("disabled", true);

    try {
      await joinFaceSwap(ctx);
      updateFaceSwapStatus(ctx, "Acquiring resource ID...", "info");
      const acquired = await acquireResourceId(ctx);
      if (!acquired) {
        updateFaceSwapStatus(ctx, "Failed to acquire resource ID", "danger");
        $(this).prop("disabled", false);
        return;
      }

      updateFaceSwapStatus(ctx, "Starting face swap session...", "info");
      const started = await startFaceSwapSession(ctx);
      if (!started) {
        updateFaceSwapStatus(ctx, "Failed to start face swap session", "danger");
        $(this).prop("disabled", false);
        return;
      }

      updateFaceSwapStatus(ctx, "Uploading default face image...", "info");
      const uploadedDefault = await uploadDefaultFaceImage(ctx);
      if (uploadedDefault) {
        updateFaceSwapStatus(ctx, "Face swap ready! Default image applied.", "success");
      } else {
        updateFaceSwapStatus(ctx, "Face swap ready! Default image upload failed.", "warning");
      }
      $(ctx.selectors.upload).attr("disabled", false);
      $(ctx.selectors.stop).attr("disabled", false);
    } catch (error) {
      console.error("Face swap join error:", error);
      updateFaceSwapStatus(ctx, `Failed to start face swap: ${error.message}`, "danger");
      $(this).prop("disabled", false);
    }
  });

  $(ctx.selectors.stop).click(async function () {
    updateFaceSwapStatus(ctx, "Stopping face swap...", "warning");
    $(this).prop("disabled", true);

    try {
      await leaveFaceSwap(ctx);
      await stopFaceSwapSession(ctx);
      updateFaceSwapStatus(ctx, "Face swap stopped", "info");
      $(ctx.selectors.start).attr("disabled", false);
      $(ctx.selectors.upload).attr("disabled", true);
    } catch (error) {
      console.error("Face swap leave error:", error);
      updateFaceSwapStatus(ctx, `Error stopping face swap: ${error.message}`, "danger");
    } finally {
      $(this).prop("disabled", false);
    }
  });
}

async function uploadDefaultFaceImage(ctx) {
  try {
    if (!ctx.options.resourceId || !ctx.options.sessionId) {
      return false;
    }
    const response = await fetch("../assets/jisoo.jpg", { cache: "no-store" });
    if (!response.ok) {
      return false;
    }
    const blob = await response.blob();
    const file = new File([blob], "jisoo.jpg", { type: blob.type || "image/jpeg" });
    return await uploadFaceImage(ctx, file);
  } catch (error) {
    console.error("Default face image upload error:", error);
    return false;
  }
}

function bindFileInputUI(selector) {
  const input = $(selector);
  if (!input.length) {
    return;
  }
  const textEl = input.closest(".file-input-group").find(".file-input-text");
  if (!textEl.length) {
    return;
  }
  const defaultText = textEl.data("default-text") || "No file chosen";
  input.on("change", function () {
    const file = this.files && this.files[0] ? this.files[0] : null;
    textEl.text(file ? file.name : defaultText);
  });
}

function initFileInputs() {
  ["#face-image-2"].forEach(bindFileInputUI);
}

faceSwapContexts.forEach((ctx) => bindFaceSwapUI(ctx));
faceSwapContexts.forEach((ctx) => ensureFaceSwapPlaceholder(ctx));
initFileInputs();
async function join() {
  // create Agora client

  if (options.role === "audience") {
    client.setClientRole(options.role, {
      level: options.audienceLatency
    });
  } else {
    client.setClientRole(options.role);
  }
  // Always listen for remote publishes so host can subscribe to face swap outputs.
  client.getListeners("user-joined").includes(handleUserJoined) || client.on("user-joined", handleUserJoined);
  client.getListeners("user-published").includes(handleUserPublished) || client.on("user-published", handleUserPublished);
  client.getListeners("user-unpublished").includes(handleUserUnpublished) || client.on("user-unpublished", handleUserUnpublished);

  // join the channel
  options.uid = await client.join(options.appid, options.channel, options.token || null, options.uid || null);
  syncHostUidOptionsFromRemoteUsers();
  startHostUidSync();
}

// Face swap API functions
async function acquireResourceId(ctx) {
  if (!ctx.options.channel) {
    console.error("Failed to acquire resource ID: channel is empty");
    return false;
  }

  const response = await fetch(`${ctx.options.apiBaseUrl}/faceswap/acquire`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ctx.options.apiToken}`
    },
    body: JSON.stringify({
      appid: ctx.options.appid,
      channel_id: ctx.options.channel,
      publish_uid: ctx.options.publishUid.toString(),
      instance_id: ctx.options.instanceId
    })
  });

  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch (error) {
    console.error("Failed to parse acquire response:", response.status, responseText);
    return false;
  }

  if (response.ok && (result.code === 200 || result.resource_id)) {
    ctx.options.resourceId = result.resource_id;
    console.log('Acquired resource ID:', ctx.options.resourceId);
    return true;
  } else {
    console.error('Failed to acquire resource ID:', {
      status: response.status,
      code: result.code,
      message: result.message,
      body: result
    });
    return false;
  }
}

async function startFaceSwapSession(ctx) {
  if (!ctx.options.subscribeUid) {
    updateFaceSwapStatus(ctx, "Please select a Host UID before starting face swap.", "warning");
    return false;
  }
  const response = await fetch(`${ctx.options.apiBaseUrl}/faceswap/resourceid/${ctx.options.resourceId}/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ctx.options.apiToken}`
    },
    body: JSON.stringify({
      instance_id: ctx.options.instanceId,
      maxIdleTime: 60,
      app_id: ctx.options.appid,
      channel_id: ctx.options.channel,
      token: ctx.options.token,
      publish_uid: ctx.options.publishUid.toString(),
      video_width: 1280,
      video_height: 720,
      video_fps: 30,
      subscribe_video_uid: ctx.options.subscribeUid,
      subscribe_audio_uid: ctx.options.subscribeUid,
      publish_video: true,
      publish_audio: false
    })
  });

  const result = await response.json();
  if (result.code === 200) {
    ctx.options.sessionId = result.session_id;
    console.log('Started face swap session:', ctx.options.sessionId);
    return true;
  } else {
    console.error('Failed to start face swap session:', result.message);
    return false;
  }
}

async function uploadFaceImage(ctx, file) {
  const formData = new FormData();
  formData.append('file', file);

  console.log("Uploading face image request:", {
    url: `${ctx.options.apiBaseUrl}/faceswap/resourceid/${ctx.options.resourceId}/sid/${ctx.options.sessionId}/source`,
    resourceId: ctx.options.resourceId,
    sessionId: ctx.options.sessionId,
    fileName: file ? file.name : null,
    fileSize: file ? file.size : null
  });

  const response = await fetch(`${ctx.options.apiBaseUrl}/faceswap/resourceid/${ctx.options.resourceId}/sid/${ctx.options.sessionId}/source`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${ctx.options.apiToken}`
    },
    body: formData
  });

  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch (error) {
    console.error("Failed to parse upload response:", response.status, responseText);
    return false;
  }

  console.log("Upload face response:", {
    status: response.status,
    result
  });

  if (response.ok && result.code === 200) {
    console.log('Face image uploaded successfully');
    return true;
  } else {
    console.error('Failed to upload face image:', result.message);
    return false;
  }
}

async function stopFaceSwapSession(ctx) {
  if (!ctx.options.resourceId || !ctx.options.sessionId) {
    return;
  }

  const response = await fetch(`${ctx.options.apiBaseUrl}/faceswap/resourceid/${ctx.options.resourceId}/sid/${ctx.options.sessionId}/stop`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ctx.options.apiToken}`
    },
    body: JSON.stringify({
      app_id: ctx.options.appid,
      channel_id: ctx.options.channel,
      publish_uid: ctx.options.publishUid.toString(),
      instance_id: ctx.options.instanceId
    })
  });

  const result = await response.json();
  if (result.code === 200) {
    console.log('Face swap session stopped');
  } else {
    console.error('Failed to stop face swap session:', result.message);
  }
}

function createFaceSwapHandlers(ctx) {
  return {
    published: function (user, mediaType) {
      console.log('"user-published" event for face swap users is triggered.');
      if (user.uid !== ctx.options.publishUid) {
        console.log(`Ignore non-target UID for face swap: ${user.uid}`);
        return;
      }
      const id = user.uid;
      ctx.users[id] = user;
      $(`#faceswap-label-${ctx.options.publishUid}`).text(`faceSwap(${id})`);
      subscribeFaceSwap(ctx, user, mediaType);
    },
    unpublished: function (user, mediaType) {
      console.log('"user-unpublished" event for face swap users is triggered.');
      if (mediaType === 'video') {
        const id = user.uid;
        delete ctx.users[id];
        $(`#faceswap-player-wrapper-${id}`).remove();
        if (id === ctx.options.publishUid) {
          $(`#faceswap-label-${ctx.options.publishUid}`).text("");
        }
      }
    }
  };
}

async function joinFaceSwap(ctx) {
  ctx.options.channel = options.channel;
  console.log('Face swap will use host client to subscribe:', ctx.options.publishUid);
}

async function leaveFaceSwap(ctx) {
  if (!ctx) {
    return;
  }

  // Remove face swap users and player views
  for (const uid in ctx.users) {
    $(`#faceswap-player-wrapper-${uid}`).remove();
  }
  ctx.users = {};
  ensureFaceSwapPlaceholder(ctx);
  console.log("Face swap UI cleared (no audience client)");
  showHostPreviewIfSelected();
}

async function leave() {
  // remove remote users and player views
  remoteUsers = {};
  faceSwapContexts.forEach((ctx) => {
    $(ctx.selectors.list).html("");
    ensureFaceSwapPlaceholder(ctx);
  });

  // leave the channel
  await client.leave();
  clearHostPreview();
  stopHostUidSync();
  resetHostUidOptions();
  $("#join").attr("disabled", false);
  $("#leave").attr("disabled", true);
  console.log("client leaves channel success");
}
async function subscribe(user, mediaType) {
  const uid = user.uid;
  // subscribe to a remote user
  await client.subscribe(user, mediaType);
  console.log("subscribe success");
  if (mediaType === 'video') {
    // UI for main client remote videos is disabled (container removed)
    console.log(`remote video received from uid=${uid}, UI container not shown`);
  }
  if (mediaType === 'audio') {
    user.audioTrack.play();
  }
}
function findFaceSwapContextByPublishUid(uid) {
  return faceSwapContexts.find((ctx) => ctx.options.publishUid === uid);
}

function handleUserPublished(user, mediaType) {
  //print in the console log for debugging 
  console.log('"user-published" event for remote users is triggered.');
  const id = user.uid;
  remoteUsers[id] = user;
  if (!isFaceSwapPublishUid(id)) {
    ensureHostUidOption(id);
  }
  if (mediaType === "video" && selectedHostUid && id.toString() === selectedHostUid.toString()) {
    if (!hostPreviewState.isPlaying || hostPreviewState.uid !== selectedHostUid) {
      playHostPreview(selectedHostUid);
    }
  }
  const faceSwapCtx = findFaceSwapContextByPublishUid(id);
  if (faceSwapCtx) {
    subscribeFaceSwap(faceSwapCtx, user, mediaType);
    return;
  }
  if (selectedHostUid && id.toString() === selectedHostUid.toString() && mediaType === "audio") {
    subscribe(user, mediaType);
  }
}
function handleUserJoined(user) {
  const id = user.uid;
  remoteUsers[id] = user;
  if (!isFaceSwapPublishUid(id)) {
    ensureHostUidOption(id);
  }
}
function handleUserUnpublished(user, mediaType) {
  //print in the console log for debugging
  console.log('"user-unpublished" event for remote users is triggered.');
  if (mediaType === 'video') {
    const id = user.uid;
    delete remoteUsers[id];
    $(`#player-wrapper-${id}`).remove();
    const faceSwapCtx = findFaceSwapContextByPublishUid(id);
    if (faceSwapCtx) {
      delete faceSwapCtx.users[id];
      $(`#faceswap-player-wrapper-${id}`).remove();
      if (id === faceSwapCtx.options.publishUid) {
        $(`#faceswap-label-${faceSwapCtx.options.publishUid}`).text("");
      }
    }
    if (selectedHostUid && id.toString() === selectedHostUid.toString()) {
      clearHostPreview();
      showHostPreviewIfSelected();
    }
    removeHostUidOption(id);
  }
}

client.on("user-left", function (user) {
  const id = user.uid;
  delete remoteUsers[id];
  removeHostUidOption(id);
});

async function subscribeFaceSwap(ctx, user, mediaType) {
  const uid = user.uid;
  // subscribe to a remote user
  await client.subscribe(user, mediaType);
  console.log("Face swap subscribe success");
  if (mediaType === 'video') {
    clearHostPreview();
    ctx.users[uid] = user;
    $(ctx.selectors.list).find(".faceswap-placeholder").remove();
    const player = $(`
      <div id="faceswap-player-wrapper-${uid}">
        <p class="player-name">faceSwap(${uid})</p>
        <div id="faceswap-player-${uid}" class="player"></div>
      </div>
    `);
    $(ctx.selectors.list).append(player);
    user.videoTrack.play(`faceswap-player-${uid}`, {
      fit: "contain"
    });
  }
  if (mediaType === 'audio') {
    user.audioTrack.play();
  }
}
