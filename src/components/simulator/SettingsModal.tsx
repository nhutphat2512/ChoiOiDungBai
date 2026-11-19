/**
 * SettingsModal.tsx
 * Driver World-inspired Complete Settings Modal for Hoi An Open World.
 * Faithfully matches screenshot reference:
 * - Obsidian forest green theme (#0d1914) with emerald accents
 * - 15 real working settings with live feedback
 * - Interactive modals for Update History, Giftcode, How to Play guide
 */

import React, { useState, useEffect } from 'react';
import {
  SettingsManager,
  GameSettings,
  GraphicsQuality,
  FPSLimit,
  SensitivityLevel,
  LightingPreset,
} from './SettingsManager.ts';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetGame: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  onPlayIntro: () => void;
  onRedeemLantern: (code:string)=>boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onResetGame,
  onToggleFullscreen,
  isFullscreen,
  onPlayIntro,
  onRedeemLantern,
}) => {
  const settingsMgr = SettingsManager.getInstance();
  const [settings, setSettings] = useState<GameSettings>(settingsMgr.getSettings());

  useEffect(() => {
    return settingsMgr.subscribe((next) => setSettings(next));
  }, [settingsMgr]);

  // Sub-dialogs
  const [showHistory, setShowHistory] = useState(false);
  const [showGiftcode, setShowGiftcode] = useState(false);
  const [giftcodeValue, setGiftcodeValue] = useState('');
  const [giftcodeMsg, setGiftcodeMsg] = useState('');
  const [showAudioSliders, setShowAudioSliders] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  if (!isOpen) return null;

  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    settingsMgr.updateSetting(key, val);
    setSettings(settingsMgr.getSettings());
  };

  const handleApplyGiftcode = () => {
    const code = giftcodeValue.trim().toUpperCase();
    if (code === 'HOIAN2026' || code === 'BAICHOI' || code === 'CHOIOI') {
      setGiftcodeMsg(onRedeemLantern(code)?'Đã thêm một đèn hoa đăng vào túi.':'Bạn đã nhận quà từ mã này trong phiên chơi.');
    } else {
      setGiftcodeMsg('Mã quà tặng không hợp lệ hoặc đã hết lượt.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75">
      <div className="relative w-full max-w-xl max-h-[90vh] bg-[#0c1813] border border-[#1b3829] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-[#e2f0e8]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#183424] bg-[#0e1d16]">
          <div>
            <span className="text-xs font-semibold tracking-wider text-[#22c55e] uppercase">
              Tùy chỉnh
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-white">Cài đặt</h2>
          </div>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-[#13271d] hover:bg-[#1a3528] text-neutral-300 hover:text-white flex items-center justify-center border border-[#234533] transition-colors text-xs font-bold cursor-pointer"
            title="Đóng"
          >
            Đóng
          </button>
        </div>

        {/* Scrollable Settings List */}
        <div className="settings-fields flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-4 divide-y divide-[#183324] text-sm">
          {/* Card: Version & Update History */}
          <div className="pt-2 flex items-center justify-between">
            <div>
              <div className="font-bold text-white text-base">Hội An 3.5.0 Pro</div>
              <div className="text-xs text-[#8ca395]">Mỗi con phố một câu chuyện</div>
            </div>
            <button
              onClick={() => setShowHistory(true)}
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-[#22c55e] border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              Lịch sử cập nhật
            </button>
          </div>

          {/* Card: Control Device */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Điều khiển</div>
              <div className="text-xs text-[#8ca395]">
                {settings.controlDevice === 'keyboard' ? 'Máy tính (Bàn phím & Chuột)' : 'Cảm ứng điện thoại (Cần lái)'}
              </div>
            </div>
            <button
              onClick={() =>
                update('controlDevice', settings.controlDevice === 'keyboard' ? 'touch' : 'keyboard')
              }
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-white border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              Đổi thiết bị
            </button>
          </div>

          {/* Card: Giftcode */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Giftcode</div>
              <div className="text-xs text-[#8ca395]">Đổi mã lấy quà lưu niệm hoặc đèn hoa đăng</div>
            </div>
            <button
              onClick={() => setShowGiftcode(true)}
              className="px-4 py-2 bg-[#22c55e] hover:bg-[#1ea850] text-[#071d11] font-bold rounded-xl text-xs transition shadow-lg shadow-green-950/40 cursor-pointer"
            >
              Nhập Giftcode
            </button>
          </div>

          {/* Card: Intro / Prologue */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Đoạn mở đầu</div>
              <div className="text-xs text-[#8ca395]">Giới thiệu không gian Hội An & Bài Chòi</div>
            </div>
            <button
              onClick={() => {
                onClose();
                onPlayIntro();
              }}
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-neutral-200 border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              Xem intro
            </button>
          </div>

          {/* Card: Audio Sliders Trigger */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Âm thanh</div>
              <div className="text-xs text-[#8ca395]">Nhạc nền, hiệu ứng, và giọng hô hát Bài Chòi</div>
            </div>
            <button
              onClick={() => setShowAudioSliders(!showAudioSliders)}
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-[#22c55e] border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              {showAudioSliders ? 'Thu gọn' : 'Chỉnh âm lượng'}
            </button>
          </div>

          {/* Detailed Audio Sliders Drawer */}
          {showAudioSliders && (
            <div className="p-4 bg-[#09140f] rounded-xl border border-[#1b3829] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#a8c2b3]">Bật/Tắt toàn bộ âm thanh:</span>
                <input
                  type="checkbox"
                  checked={!settings.isMuted}
                  onChange={(e) => update('isMuted', !e.target.checked)}
                  className="w-4 h-4 accent-[#22c55e] rounded"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#a8c2b3] mb-1">
                  <span>Âm lượng tổng (Master):</span>
                  <span className="font-semibold text-[#22c55e]">{settings.masterVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.masterVolume}
                  onChange={(e) => update('masterVolume', parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-[#173022] rounded-lg accent-[#22c55e] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#a8c2b3] mb-1">
                  <span>Nhạc nền & Tiếng gió ven sông:</span>
                  <span className="font-semibold text-[#22c55e]">{settings.musicVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.musicVolume}
                  onChange={(e) => update('musicVolume', parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-[#173022] rounded-lg accent-[#22c55e] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#a8c2b3] mb-1">
                  <span>Giọng hô Bài Chòi & Hiệu ứng mõ trống:</span>
                  <span className="font-semibold text-[#22c55e]">{settings.sfxVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.sfxVolume}
                  onChange={(e) => update('sfxVolume', parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-[#173022] rounded-lg accent-[#22c55e] cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Card: Reset / Play From Start */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Chơi lại từ đầu</div>
              <div className="text-xs text-[#8ca395]">Đặt lại vị trí, nhiệm vụ và hồ sơ khám phá</div>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Bạn có chắc chắn muốn chơi lại từ đầu? Toàn bộ tiến trình sẽ được đặt lại.')) {
                  onResetGame();
                  onClose();
                }
              }}
              className="px-4 py-2 bg-[#2d1717] hover:bg-[#3f1e1e] text-[#f87171] border border-[#522525] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              Chơi lại từ đầu
            </button>
          </div>

          {/* Setting: City Clock info */}
          <div className="pt-4">
            <div className="font-semibold text-white">Đồng hồ thành phố</div>
            <div className="text-xs text-[#8ca395]">
              Một ngày trong game bằng 25 phút chơi thực. Thời gian ảnh hưởng đến ánh sáng nắng vàng và ánh đèn lồng phố Hội.
            </div>
          </div>

          {/* Setting: Lighting Preset (Day / Sunset / Night) */}
          <div className="pt-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-white">Ánh sáng & Thời điểm trong ngày</div>
              <div className="text-xs text-[#8ca395]">Chuyển đổi Sáng, Chiều, Hoàng hôn hoặc Đêm hội hoa đăng.</div>
            </div>
            <select
              value={settings.lightingPreset}
              onChange={(e) => update('lightingPreset', e.target.value as LightingPreset)}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value="auto">Tự động theo giờ game</option>
              <option value="morning">Sáng nắng dịu</option>
              <option value="afternoon">Chiều vàng nắng</option>
              <option value="sunset">Hoàng hôn sông Hoài</option>
              <option value="night">Đêm hội hoa đăng</option>
            </select>
          </div>

          <label className="pt-4 flex items-center justify-between text-white">Thời tiết
            <select className="bg-[#12241b] rounded-xl p-2" value={settings.weather} onChange={e=>update('weather',e.target.value as GameSettings['weather'])}>
              <option value="clear">Trời quang</option><option value="overcast">Nhiều mây</option><option value="rain">Mưa</option>
            </select>
          </label>
          {/* Setting: Brightness / Exposure Slider */}
          <div className="pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-white">Độ sáng không gian 3D</div>
                <div className="text-xs text-[#8ca395]">Tăng hoặc giảm độ sáng tổng thể phù hợp màn hình thiết bị.</div>
              </div>
              <span className="font-mono font-bold text-[#22c55e] text-xs">
                {Math.round(settings.brightness * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.05"
              value={settings.brightness}
              onChange={(e) => update('brightness', parseFloat(e.target.value))}
              className="w-full h-1.5 bg-[#173022] rounded-lg accent-[#22c55e] cursor-pointer"
            />
          </div>

          {/* Setting: 3D Graphics Quality */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Chất lượng 3D</div>
              <div className="text-xs text-[#8ca395]">Cao/Siêu nét: bóng mềm, phản sáng vật liệu. Máy yếu nên chọn Vừa/Tiết kiệm.</div>
            </div>
            <select
              value={settings.graphicsQuality}
              onChange={(e) => update('graphicsQuality', e.target.value as GraphicsQuality)}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value="ultra">Siêu nét (Ultra)</option>
              <option value="high">Cao (High)</option>
              <option value="medium">Vừa (Medium)</option>
              <option value="low">Tiết kiệm (Low)</option>
            </select>
          </div>

          {/* Setting: FPS Limit */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Giới hạn FPS</div>
              <div className="text-xs text-[#8ca395]">FPS thực tế phụ thuộc màn hình và thiết bị.</div>
            </div>
            <select
              value={settings.fpsLimit}
              onChange={(e) => update('fpsLimit', parseInt(e.target.value, 10) as FPSLimit)}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value={30}>30 FPS</option>
              <option value={60}>60 FPS</option>
              <option value={90}>90 FPS</option>
              <option value={120}>120 FPS</option>
            </select>
          </div>

          {/* Setting: Auto Raincoat */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Tự mặc áo tơi / che ô</div>
              <div className="text-xs text-[#8ca395]">Tự khoác áo che mưa khi gặp thời tiết chuyển mưa bên sông Hoài.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoRaincoat}
              onChange={(e) => update('autoRaincoat', e.target.checked)}
              className="w-5 h-5 accent-[#22c55e] rounded cursor-pointer"
            />
          </div>

          {/* Setting: Show Small FPS Counter */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Hiện FPS nhỏ</div>
              <div className="text-xs text-[#8ca395]">Hiện số khung hình mỗi giây cạnh bản đồ nhỏ.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.showFPS}
              onChange={(e) => update('showFPS', e.target.checked)}
              className="w-5 h-5 accent-[#22c55e] rounded cursor-pointer"
            />
          </div>

          {/* Setting: Walk Camera Mode */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Camera đi bộ</div>
              <div className="text-xs text-[#8ca395]">Hướng đẩy phím di chuyển tính theo hướng đang nhìn.</div>
            </div>
            <select
              value={settings.walkCameraMode}
              onChange={(e) => update('walkCameraMode', e.target.value as 'view' | 'free')}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value="view">Theo góc nhìn</option>
              <option value="free">Tự do</option>
            </select>
          </div>

          {/* Setting: Horizontal Camera Sensitivity */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Độ nhạy nhìn ngang khi đi bộ</div>
              <div className="text-xs text-[#8ca395]">Dùng chung cho chuột và thao tác vuốt xoay.</div>
            </div>
            <select
              value={settings.cameraSensitivityX}
              onChange={(e) => update('cameraSensitivityX', e.target.value as SensitivityLevel)}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value="slow">Chậm</option>
              <option value="medium">Vừa</option>
              <option value="fast">Nhanh</option>
              <option value="very_fast">Rất nhanh</option>
            </select>
          </div>

          {/* Setting: Vertical Camera Sensitivity */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Độ nhạy nhìn dọc khi đi bộ</div>
              <div className="text-xs text-[#8ca395]">Dùng chung cho chuột và thao tác vuốt xoay.</div>
            </div>
            <select
              value={settings.cameraSensitivityY}
              onChange={(e) => update('cameraSensitivityY', e.target.value as SensitivityLevel)}
              className="bg-[#12241b] border border-[#1e422f] text-white text-xs rounded-xl px-3 py-2 outline-none focus:border-[#22c55e]"
            >
              <option value="slow">Chậm</option>
              <option value="medium">Vừa</option>
              <option value="fast">Nhanh</option>
              <option value="very_fast">Rất nhanh</option>
            </select>
          </div>

          {/* Setting: Invert Vertical Axis */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Đảo trục nhìn dọc (Invert Y)</div>
              <div className="text-xs text-[#8ca395]">Kéo chuột lên để nhìn xuống và ngược lại.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.invertY}
              onChange={(e) => update('invertY', e.target.checked)}
              className="w-5 h-5 accent-[#22c55e] rounded cursor-pointer"
            />
          </div>

          {/* Setting: Head Bobbing */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Lắc nhẹ theo bước chân</div>
              <div className="text-xs text-[#8ca395]">Tắt mặc định để dễ nhìn ở góc thứ nhất.</div>
            </div>
            <input
              type="checkbox"
              checked={settings.headBob}
              onChange={(e) => update('headBob', e.target.checked)}
              className="w-5 h-5 accent-[#22c55e] rounded cursor-pointer"
            />
          </div>

          {/* Setting: Fullscreen Toggle */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Chế độ toàn màn hình</div>
              <div className="text-xs text-[#8ca395]">Mở rộng khung nhìn toàn bộ màn hình để trải nghiệm chân thực.</div>
            </div>
            <button
              onClick={onToggleFullscreen}
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-[#22c55e] border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              {isFullscreen ? 'Thoát toàn màn hình' : 'Bật toàn màn hình'}
            </button>
          </div>

          {/* Guide / How to Play */}
          <div className="pt-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Hướng dẫn chơi & Văn hóa Bài Chòi</div>
              <div className="text-xs text-[#8ca395]">Cách di chuyển, tương tác và luật chơi Bài Chòi Hội An.</div>
            </div>
            <button
              onClick={() => setShowGuide(true)}
              className="px-4 py-2 bg-[#142d20] hover:bg-[#1b3d2b] text-neutral-200 border border-[#235036] rounded-xl font-medium text-xs transition cursor-pointer"
            >
              Xem hướng dẫn
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#183424] bg-[#0e1d16] flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#22c55e] hover:bg-[#1ea850] text-[#071d11] font-bold rounded-xl text-xs transition"
          >
            Đã xong
          </button>
        </div>
      </div>

      {/* Submodal: Update History */}
      {showHistory && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-md bg-[#0f1f18] border border-[#1e422f] rounded-2xl p-6 text-[#e2f0e8] space-y-4">
            <div className="flex justify-between items-center border-b border-[#1f3f2e] pb-3">
              <h3 className="font-bold text-lg text-white">Lịch sử cập nhật</h3>
              <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">Đóng</button>
            </div>
            <div className="space-y-3 text-xs max-h-72 overflow-y-auto">
              <div className="p-3 bg-[#152a20] rounded-xl border border-[#214734]">
                <div className="font-bold text-[#22c55e]">Phiên bản 3.5.0 Pro (Mới nhất)</div>
                <p className="mt-1 text-gray-300">
                  - Tái cấu trúc giao diện mở thế giới theo phong cách Driver World chuẩn mực.<br/>
                  - Bổ sung hệ thống Nhiệm vụ 5 giai đoạn, Minimap định vị và Túi đồ (Backpack).<br/>
                  - Menu cài đặt 15 mục hoạt động thực tế với đồng bộ âm thanh & chất lượng 3D.<br/>
                  - Chế độ chụp ảnh Photo Mode cho phép tải ảnh kỷ niệm phố cổ về thiết bị.<br/>
                  - Tối ưu 60 FPS mượt mà, khử hoàn toàn hiện tượng nhựa ảo của nhân vật.
                </p>
              </div>
              <div className="p-3 bg-[#152a20] rounded-xl border border-[#214734]">
                <div className="font-bold text-gray-300">Phiên bản 3.4.0</div>
                <p className="mt-1 text-gray-400">
                  - Tích hợp mô phỏng sân khấu Bài Chòi dân gian và file MP3 giọng hát 30 quân bài trực tiếp.<br/>
                  - Âm thanh không gian 3D tương tác theo khoảng cách người chơi.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowHistory(false)}
              className="w-full py-2.5 bg-[#22c55e] text-[#071d11] font-bold rounded-xl text-xs"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Submodal: Giftcode */}
      {showGiftcode && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-md bg-[#0f1f18] border border-[#1e422f] rounded-2xl p-6 text-[#e2f0e8] space-y-4">
            <div className="flex justify-between items-center border-b border-[#1f3f2e] pb-3">
              <h3 className="font-bold text-lg text-white">Nhập Giftcode</h3>
              <button onClick={() => setShowGiftcode(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">Đóng</button>
            </div>
            <p className="text-xs text-gray-300">
              Nhập mã quà tặng của bạn để nhận vật phẩm đặc biệt trong game (Thử mã: <code className="text-[#22c55e] font-bold">HOIAN2026</code> hoặc <code className="text-[#22c55e] font-bold">BAICHOI</code>).
            </p>
            <input
              type="text"
              value={giftcodeValue}
              onChange={(e) => setGiftcodeValue(e.target.value)}
              placeholder="VD: HOIAN2026"
              className="w-full px-4 py-2.5 bg-[#14281f] border border-[#234d35] rounded-xl text-white outline-none focus:border-[#22c55e] text-center font-bold tracking-widest uppercase text-sm"
            />
            {giftcodeMsg && (
              <div className="text-xs p-2.5 bg-[#173024] rounded-lg text-center font-medium">
                {giftcodeMsg}
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => setShowGiftcode(false)}
                className="flex-1 py-2.5 bg-[#1a3327] text-gray-300 font-medium rounded-xl text-xs hover:bg-[#204031]"
              >
                Hủy
              </button>
              <button
                onClick={handleApplyGiftcode}
                className="flex-1 py-2.5 bg-[#22c55e] text-[#071d11] font-bold rounded-xl text-xs hover:bg-[#1ea850]"
              >
                Kích hoạt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submodal: Guide */}
      {showGuide && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-lg bg-[#0f1f18] border border-[#1e422f] rounded-2xl p-6 text-[#e2f0e8] space-y-4">
            <div className="flex justify-between items-center border-b border-[#1f3f2e] pb-3">
              <h3 className="font-bold text-lg text-white">Hướng dẫn trải nghiệm Hội An 3D</h3>
              <button onClick={() => setShowGuide(false)} className="text-gray-400 hover:text-white text-xs cursor-pointer">Đóng</button>
            </div>
            <div className="space-y-3 text-xs max-h-80 overflow-y-auto leading-relaxed text-gray-300">
              <div className="p-3 bg-[#152a20] rounded-xl">
                <span className="font-bold text-[#22c55e]">Điều khiển nhân vật:</span>
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  <li><strong className="text-white">W, A, S, D</strong> hoặc phím mũi tên: Di chuyển nhân vật dạo phố.</li>
                  <li><strong className="text-white">Shift</strong>: Chạy nhanh (sprint) dọc bờ kè sông Hoài.</li>
                  <li><strong className="text-white">Space</strong>: Nhảy.</li>
                  <li><strong className="text-white">E</strong>: Tương tác với người dân, gian hàng hoặc chòi Bài Chòi.</li>
                  <li><strong className="text-white">F</strong>: Ngồi nghỉ trên ghế đá, chòi tre ngắm cảnh.</li>
                  <li><strong className="text-white">C</strong>: Chuyển đổi góc nhìn thứ nhất (1st) và thứ ba (3rd).</li>
                  <li><strong className="text-white">P</strong>: Bật chế độ chụp ảnh kỷ niệm.</li>
                  <li><strong className="text-white">B</strong>: Mở Túi đồ (Backpack).</li>
                  <li><strong className="text-white">R</strong>: Đưa góc nhìn camera về chính diện sau lưng.</li>
                </ul>
              </div>

              <div className="p-3 bg-[#152a20] rounded-xl">
                <span className="font-bold text-[#22c55e]">Luật chơi Bài Chòi Hội An:</span>
                <p className="mt-1">
                  Người chơi ngồi trên chòi và nhận 3 thẻ bài. Anh Hiệu sẽ lắc ống thẻ tre, rút một quân bài và cất tiếng hô câu thai dí dỏm bằng điệu hò truyền thống. Khi quân bài xướng lên khớp với thẻ trên tay bạn, hãy gõ mõ báo hiệu. Khi trúng đủ 3 thẻ, bạn sẽ hô to "TỚI!" và giành chiến thắng danh dự cùng cờ hội!
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 bg-[#22c55e] text-[#071d11] font-bold rounded-xl text-xs"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
