/**
 * InventoryModal.tsx
 * Driver World-inspired Backpack / Inventory System for Hoi An Open World.
 * Triggered via [B] key or Top-Right HUD button.
 */

import React from 'react';

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  description: string;
  quantity: number;
  code: string;
  image?: string;
  actionName?: string;
}

interface InventoryModalProps {
  mode?:"hoi_an"|"binh_dinh";
  isOpen: boolean;
  onClose: () => void;
  onUseItem?: (itemId: string) => void;
  extraItems?: InventoryItem[];
}

export const INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'bai_choi_cards',
    name: 'Bộ 3 Thẻ Bài Chòi',
    category: 'Vật phẩm văn hóa',
    description: 'Thẻ tre khắc mộc hình tượng dân gian: Nhứt Nọc, Nhì Nghèo, Tam Quăn. Dùng để so điểm khi Anh Hiệu hô điệu lý.',
    quantity: 1,
    code: 'BÀI',
    image: '/assets/aistudio/The__ba_i_41bf6241.png',
    actionName: 'Xem thẻ bài',
  },
  {
    id: 'flower_lantern',
    name: 'Đèn Hoa Đăng Sông Hoài',
    category: 'Vật phẩm ước nguyện',
    description: 'Đèn giấy thủ công ngũ sắc thắp nến hoa tiêu, thả xuống sông Hoài cầu bình an và may mắn cho gia đình.',
    quantity: 5,
    code: 'ĐÈN',
    actionName: 'Thả xuống sông',
  },
  {
    id: 'vintage_camera',
    name: 'Máy Ảnh Du Lịch Phố Cổ',
    category: 'Thiết bị',
    description: 'Máy ảnh cơ lưu lại những khoảnh khắc tường vàng rêu phong và giàn hoa giấy rực rỡ bên bến thuyền.',
    quantity: 1,
    code: 'ẢNH',
    actionName: 'Chụp ảnh ngay',
  },
  {
    id: 'non_la',
    name: 'Nón Lá Xứ Quảng',
    category: 'Trang phục',
    description: 'Nón lá chằm nan tre truyền thống che nắng trưa Hội An và tạo dáng chụp ảnh lưu niệm.',
    quantity: 1,
    code: 'NÓN',
    actionName: 'Đang mặc',
  },
  {
    id: 'heritage_ticket',
    name: 'Vé Di Sản Phố Cổ Hội An',
    category: 'Thẻ thông hành',
    description: 'Vé thông hành khám phá Di sản Văn hóa Thế giới UNESCO Hội An, tham quan Chùa Cầu và Nhà Cổ.',
    quantity: 1,
    code: 'VÉ',
    actionName: 'Xem thông tin',
  },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  mode="hoi_an",
  isOpen,
  onClose,
  onUseItem,
  extraItems=[],
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="relative w-full max-w-xl bg-[#0c1813] border border-[#1b3829] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-[#e2f0e8]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#183424] bg-[#0e1d16]">
          <div>
            <span className="text-xs font-semibold tracking-wider text-[#22c55e] uppercase">
              Hành trang
            </span>
            <h2 className="text-xl font-bold tracking-tight text-white">Túi đồ cá nhân</h2>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-[#13271d] hover:bg-[#1a3528] text-neutral-300 hover:text-white flex items-center justify-center border border-[#234533] transition-colors text-xs font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>

        {/* Item List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 max-h-[65vh]">
          {[...extraItems,...INVENTORY_ITEMS.filter(item=>mode==='hoi_an'||item.id!=='flower_lantern')].map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-[#12241b] border border-[#1d3d2a] rounded-xl flex items-center gap-4 hover:border-[#22c55e]/50 transition"
            >
              <div className="w-14 h-14 rounded-lg bg-[#0a150f] border border-[#1b3827] flex items-center justify-center overflow-hidden shrink-0">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1" />
                ) : (
                  <span className="text-[11px] font-black tracking-wider text-[#22c55e]">{item.code}</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-sm truncate">{item.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1b3827] text-[#22c55e] font-medium">
                    x{item.quantity}
                  </span>
                </div>
                <div className="text-[11px] text-[#22c55e] font-medium">{item.category}</div>
                <p className="text-xs text-[#8ca395] line-clamp-2 mt-0.5">{item.description}</p>
              </div>

              {item.actionName && (
                <button
                  disabled={item.quantity<=0}
                  onClick={() => {
                    onUseItem?.(item.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-[#1b3d2b] hover:bg-[#22c55e] text-[#22c55e] hover:text-[#071d11] font-semibold text-xs rounded-lg transition border border-[#235036] shrink-0"
                >
                  {item.actionName}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#183424] bg-[#0e1d16] flex items-center justify-between text-xs text-[#8ca395]">
          <span>Phím tắt: Bấm <strong className="text-white">[B]</strong> để đóng/mở túi đồ</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#22c55e] hover:bg-[#1ea850] text-[#071d11] font-bold rounded-xl text-xs transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
