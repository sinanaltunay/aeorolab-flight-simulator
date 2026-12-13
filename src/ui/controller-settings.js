import { registerSettingsSection } from './panels.js';
import { el } from './util.js';
import { AXIS_DEFAULTS, BUTTON_DEFAULTS, TRIGGER_ACTIONS, gamepadProfile, profileKey } from '../flight/gamepad-profile.js';

const labels = {
  roll: 'Yatış', pitch: 'Yunuslama', yaw: 'Dümen', throttle: 'Gaz / kolektif',
  brake: 'Fren', flapsDown: 'Flap indir', flapsUp: 'Flap topla', camera: 'Kamera', yawLeft: 'Sol dümen',
  yawRight: 'Sağ dümen', throttleDown: 'Gaz azalt', throttleUp: 'Gaz artır', reset: 'Yeniden başlat',
  pause: 'Duraklat', reverser: 'Ters itki', view: 'Kokpit / dış görünüm', gear: 'İniş takımı',
  landingLights: 'İniş farları', speedbrake: 'Hava freni', autopilot: 'Otopilot', hud: 'HUD', help: 'Yardım',
};

function field(parent, name, values, initial, change) {
  const label = el('label', 'gkp-choice', parent, name);
  const select = el('select', null, label);
  select.style.cssText = 'font:inherit;padding:4px;min-width:0;color-scheme:dark';
  for (const [value, title] of values) select.add(new Option(title, value));
  select.value = String(initial);
  select.addEventListener('change', () => change(select.value));
  return select;
}

function indices(length, prefix) {
  return [[-1, 'Atanmamış'], ...Array.from({ length }, (_, i) => [i, prefix + i])];
}

export function registerControllerSettings(input) {
  registerSettingsSection('controller', (section, ui) => {
    ui.heading('Oyun kolu');
    const panel = el('details', 'gkp-more', section);
    el('summary', null, panel, 'Tanılama ve kalibrasyon');
    const device = el('p', 'gkp-note', panel);
    const raw = el('pre', 'gkp-note', panel);
    raw.style.cssText = 'white-space:pre-wrap;font-variant-numeric:tabular-nums';
    const editor = el('div', null, panel);
    const notice = el('p', 'gkp-note', panel);
    let key, timer;
    function edit(pad) {
      editor.replaceChildren();
      if (!pad) return;
      let draft = gamepadProfile(pad, input.padProfile);
      const apply = () => {
        notice.textContent = input.configurePad(pad, draft) ? 'Profil bu tarayıcıda kaydedildi.' : 'Profil yalnızca bu oturumda etkin.';
      };
      const axisChoice = field(editor, 'Uçuş ekseni', Object.keys(AXIS_DEFAULTS).map(k => [k, labels[k]]), 'roll', drawAxis);
      const axisBox = el('div', null, editor);
      function drawAxis(action) {
        axisBox.replaceChildren();
        const axis = draft.axes[action];
        field(axisBox, 'Fiziksel eksen', indices(pad.axes.length, 'A'), axis.index, v => {
          axis.index = Number(v); axis.center = 0; apply();
        });
        for (const [prop, title, opts] of [
          ['sensitivity', 'Hassasiyet', [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]],
          ['deadzone', 'Ölü bölge', [0, 0.05, 0.1, 0.12, 0.15, 0.2, 0.3, 0.5]],
        ]) {
          field(axisBox, title, opts.map(n => [n, Math.round(n * 100) + '%']), axis[prop], v => { axis[prop] = Number(v); apply(); });
        }
        field(axisBox, 'Eksen yönü', [[0, 'Normal'], [1, 'Ters']], Number(axis.inverted), v => { axis.inverted = v === '1'; apply(); });
      }
      drawAxis(axisChoice.value);
      const center = el('button', 'gkp-btn', editor, 'Çubukların nötr konumunu kaydet');
      center.type = 'button';
      center.onclick = () => {
        const live = input.currentPad;
        if (!live || profileKey(live) !== key) return;
        for (const axis of Object.values(draft.axes)) {
          if (axis.index >= 0) axis.center = Math.max(-0.95, Math.min(0.95, live.axes[axis.index]));
        }
        apply();
      };
      const buttonChoice = field(editor, 'Düğme işlevi', Object.keys(BUTTON_DEFAULTS).map(k => [k, labels[k]]), 'brake', drawButton);
      const buttonBox = el('div', null, editor);
      function drawButton(action) {
        buttonBox.replaceChildren();
        const options = indices(pad.buttons.length, 'B');
        if (TRIGGER_ACTIONS.includes(action)) {
          pad.axes.forEach((_, i) => options.push([`+${i}`, `A${i} (−1 → +1)`], [`~${i}`, `A${i} (+1 → −1)`]));
        }
        const trigger = draft.triggers[action];
        const value = trigger ? (trigger.inverted ? '~' : '+') + trigger.index : draft.buttons[action];
        field(buttonBox, 'Fiziksel girdi', options, value, v => {
          if (v.startsWith('+') || v.startsWith('~')) {
            draft.triggers[action] = { index: Number(v.slice(1)), inverted: v.startsWith('~') };
            draft.buttons[action] = -1;
            apply();
            return;
          }
          const index = Number(v);
          const old = Object.keys(draft.buttons).find(k => draft.buttons[k] === index && k !== action);
          if (index >= 0 && old && (action === 'landingLights' || old === 'landingLights')) {
            notice.textContent = labels[old] + ' için ayrılmış. Önce düğmeyi boşaltın veya başka bir düğme seçin.';
            drawButton(action);
            return;
          }
          delete draft.triggers[action];
          if (index >= 0 && old) draft.buttons[old] = -1;
          draft.buttons[action] = index;
          apply();
          if (index >= 0 && old) notice.textContent += ' Önceki atama kaldırıldı: ' + labels[old];
        });
      }
      drawButton(buttonChoice.value);
      const reset = el('button', 'gkp-btn', editor, 'Kol profilini sıfırla');
      reset.type = 'button';
      reset.onclick = () => { draft = gamepadProfile(pad); apply(); edit(pad); };
    }
    function refresh() {
      const pad = input.currentPad;
      const next = pad ? profileKey(pad) : '';
      if (next !== key) {
        key = next;
        device.textContent = pad ? pad.id + (pad.mapping === 'standard' ? ' · Standart eşleme' : ' · Özel eşleme')
          : 'Alıcıyı bağlayıp koldaki bir düğmeye basın.';
        notice.textContent = pad && pad.mapping !== 'standard' ? 'Kolu hareket ettirip aşağıdaki numaraları işlevlere atayın.' : '';
        edit(pad);
      }
      raw.textContent = pad ? [Array.from(pad.axes, (n,i) => 'A' + i + ' ' + n.toFixed(2)).join('   '),
        Array.from(pad.buttons, (b,i) => 'B' + i + ' ' + b.value.toFixed(2) + (b.pressed ? '●' : '')).join('   ')].join('\n') : '';
    }
    input.setPadEditing(true);
    panel.ontoggle = () => {
      clearInterval(timer);
      if (panel.open) { refresh(); timer = setInterval(refresh, 120); }
    };
    return () => { panel.ontoggle = null; clearInterval(timer); input.setPadEditing(false); };
  });
}
