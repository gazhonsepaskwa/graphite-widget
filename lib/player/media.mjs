const audioExtension = /\.(wav|mp3|m4a|aac|ogg|opus|flac)$/i;
const videoExtension = /\.(mp4|webm|mov|ogv|m4v)$/i;

export function audioName(path) {
  if (typeof path !== 'string' || !path.startsWith('sandbox:')) return undefined;
  const name = path.split('/').at(-1);
  return audioExtension.test(name) ? name : undefined;
}

function defineCapturedMedia(element, kind) {
  customElements.define('captured-' + kind, class extends HTMLElement {
    update(clip) {
      if (this.clip?.id === clip.id && this.clip?.store === clip.store) return;
      this.clip = clip;
      if (this.isConnected) this.draw();
    }

    connectedCallback() {
      if (!this.player && this.clip) this.draw();
    }

    disconnectedCallback() {
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.release();
        this.player = undefined;
      });
    }

    release() {
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = undefined;
    }

    draw() {
      this.release();
      const clip = this.clip;
      const player = element(kind, 'captured-' + kind + '-player');
      player.controls = true;
      player.preload = 'metadata';
      player.hidden = true;
      player.setAttribute('aria-label', clip.name);
      const load = element('button', '', 'Associer le fichier ' + (kind === 'audio' ? 'audio' : 'vidéo'));
      load.type = 'button';
      const input = element('input');
      input.type = 'file';
      input.hidden = true;
      input.accept = kind === 'audio' ? 'audio/*,.wav,.mp3,.m4a,.aac,.ogg,.opus,.flac' : 'video/*,.mp4,.webm,.mov,.ogv,.m4v';
      const note = element('p', 'muted audio-status', kind === 'audio'
        ? 'Rendu audio indisponible — fichier absent de la capture.'
        : 'La capture contient le lien source de la vidéo.');
      note.setAttribute('role', 'status');
      const current = () => this.isConnected && this.player === player;
      const play = file => {
        if (!current()) return;
        this.release();
        this.url = URL.createObjectURL(file);
        player.src = this.url;
        player.hidden = false;
        load.textContent = 'Remplacer le fichier';
        note.textContent = '';
      };
      this.player = player;
      load.onclick = () => input.click();
      input.onchange = async () => {
        const file = input.files[0];
        input.value = '';
        if (!file || !current()) return;
        const extension = kind === 'audio' ? audioExtension : videoExtension;
        if (!file.type.startsWith(kind + '/') && !extension.test(file.name)) {
          note.textContent = 'Format de fichier non reconnu.';
          return;
        }
        play(file);
        try {
          await clip.store?.save(clip.id, file);
        } catch {
          if (current()) note.textContent = 'Audio chargé pour cette vue. La sauvegarde dans la session a échoué.';
        }
      };
      player.onerror = () => { if (current()) note.textContent = 'Le navigateur ne peut pas lire ce fichier.'; };
      this.replaceChildren(player, load, input, note);
      void clip.store?.load(clip.id).then(file => {
        if (file && !this.url) play(file);
      }).catch(() => {
        if (current()) note.textContent = 'Audio enregistré indisponible. Tu peux associer un fichier local.';
      });
    }
  });
}

export function defineCapturedPlayers(element) {
  defineCapturedMedia(element, 'audio');
  defineCapturedMedia(element, 'video');
}
