/**
 * QuestManager.ts
 * Manages Driver World-style Quests and Objectives for Hoi An Open World.
 * Features 5 distinct cultural and exploration chapters:
 * 1. Chào đón đến Hội An (Làm quen điều khiển & ngắm phố cổ)
 * 2. Tìm đến Hội Bài Chòi Sông Hoài (Đi theo la bàn Minimap)
 * 3. Ngồi vào Chòi & Nhận Thẻ Bài (Gặp Anh Hiệu)
 * 4. Hòa cùng ván Bài Chòi Truyền Thống (Đối chiếu quân bài & hô TỚI)
 * 5. Lưu giữ ký ức Hội An (Chụp ảnh kỷ niệm & thả đèn hoa đăng sông Hoài)
 */

import * as THREE from 'three';
import type { HeritageMode } from './HeritageModes.ts';

export interface Quest {
  id: number;
  chapter: string;
  title: string;
  speaker: string;
  dialogue: string;
  hint: string;
  targetPos: THREE.Vector3;
  targetRadius: number;
  isCompleted: boolean;
}

export const QUESTS: Quest[] = [
  {
    id: 1,
    chapter: 'CUỘC ĐẦU TIÊN · 1/5',
    title: 'Chào đón bạn đến Phố Cổ Hội An',
    speaker: 'Bác Tư (Người dân phố cổ)',
    dialogue: '“Chào mừng con đến với Hội An! Phố cổ sáng nay nắng vàng đẹp lắm. Con hãy dạo bước trên nền đá rêu phong, làm quen với ngõ nhỏ và nhìn ngắm những giàn hoa giấy rực rỡ.”',
    hint: 'Dùng WASD để đi bộ, giữ Shift để chạy nhanh. Dạo quanh phố để bắt đầu hành trình.',
    targetPos: new THREE.Vector3(0, 0, 5),
    targetRadius: 6,
    isCompleted: false,
  },
  {
    id: 2,
    chapter: 'NHIỆM VỤ KHÁM PHÁ · 2/5',
    title: 'Tìm đến Hội Bài Chòi Sông Hoài',
    speaker: 'Anh Hiệu',
    dialogue: '“Hỡi bà con cô bác gần xa! Mau chân ghé lại bến sông Hoài tham gia hội Bài Chòi xuân rộn ràng, nghe câu thai điệu lý và nhận lộc đầu năm!”',
    hint: 'Nhìn theo chấm vàng trên Minimap hoặc đi thẳng về phía bến sông để tiếp cận sân khấu Bài Chòi.',
    targetPos: new THREE.Vector3(0, 0, -3.5),
    targetRadius: 4.5,
    isCompleted: false,
  },
  {
    id: 3,
    chapter: 'TRẢI NGHIỆM DÂN GIAN · 3/5',
    title: 'Ngồi vào Chòi & Rút Thẻ Bài',
    speaker: 'Chị Hiệu',
    dialogue: '“Mời quý khách bước lên một chiếc chòi tre mát rượi, nhận lấy 3 thẻ bài may mắn để cùng so tài đối chiếu khi tiếng trống hội vang lên!”',
    hint: 'Tiến lại gần chòi tre và bấm phím [F] để ngồi vào chòi, hoặc nhấn [E] để nhận bộ thẻ bài.',
    targetPos: new THREE.Vector3(6.5, 0, -1.0),
    targetRadius: 3.0,
    isCompleted: false,
  },
  {
    id: 4,
    chapter: 'HỘI CHÒI RỘN RÃ · 4/5',
    title: 'Lắng nghe Anh Hiệu & Hô TỚI!',
    speaker: 'Anh Hiệu',
    dialogue: '“Ống thẻ lắc kêu vang, nghe câu thai truyền thống. Khi rút đúng quân trên tay, hãy gõ mõ tre và hô to TỚI để nhận cờ hội danh dự!”',
    hint: 'Lắng nghe điệu hò Bài Chòi từ file âm thanh trực tiếp, bấm đối chiếu thẻ khi quân bài được xướng tên.',
    targetPos: new THREE.Vector3(0, 0, -5.0),
    targetRadius: 5.0,
    isCompleted: false,
  },
  {
    id: 5,
    chapter: 'KỶ NIỆM PHỐ CỔ · 5/5',
    title: 'Chụp ảnh kỷ niệm & Thả đèn hoa đăng',
    speaker: 'Cô Liên (Bến sông Hoài)',
    dialogue: '“Hội Chòi thật vui vẻ! Trước khi dạo tiếp, con hãy mở máy ảnh chụp một tấm hình thật đẹp bên bờ sông Hoài lung linh để lưu giữ kỷ niệm nhé.”',
    hint: 'Bấm phím [P] hoặc nút Máy ảnh ở góc dưới bên phải để vào chế độ Chụp ảnh kỷ niệm.',
    targetPos: new THREE.Vector3(0, 0, 14.0),
    targetRadius: 5.0,
    isCompleted: false,
  },
];

export class QuestManager {
  private static instance: QuestManager;
  private currentQuestIndex: number = 0;
  private mode: HeritageMode = 'hoi_an';
  public setMode(mode: HeritageMode) { this.mode = mode; this.currentQuestIndex = 0; QUESTS.forEach(q => q.isCompleted = false); this.loadState(); this.notify(); }
  private listeners: Set<(quest: Quest, allQuests: Quest[]) => void> = new Set();

  private constructor() {
    this.loadState();
  }

  public static getInstance(): QuestManager {
    if (!QuestManager.instance) {
      QuestManager.instance = new QuestManager();
    }
    return QuestManager.instance;
  }

  public getCurrentQuest(): Quest {
    const quest = QUESTS[this.currentQuestIndex] || QUESTS[QUESTS.length - 1];
    const title = this.mode === 'binh_dinh' ? ['Khám phá sân hội Bình Định', 'Đến khu vực người Hiệu', 'Chọn chòi và nhận thẻ thử', 'Lắng nghe và chủ động báo hiệu', 'Lưu giữ kỷ niệm sân hội'][this.currentQuestIndex] : quest.title;
    return {...quest, title, speaker: 'Hướng dẫn DEMO', dialogue: ['Làm quen di chuyển và quan sát không gian dựng thử.', 'Đến hội để mở phần nhận thẻ.', 'Nhận 3 thẻ kiểm thử và chọn chòi còn trống.', 'Chỉ dùng câu thai/âm thanh đã xuất bản; khi chưa có dùng mã DEMO.', 'Chụp ảnh và đối chiếu hai bối cảnh; chi tiết thực hành chờ khảo sát.'][this.currentQuestIndex], hint: this.currentQuestIndex === 4 ? 'Nhấn P để chụp ảnh.' : 'Đi theo vị trí hướng dẫn, nhấn E để tương tác.'};
  }

  public getAllQuests(): Quest[] {
    return [...QUESTS];
  }

  public getQuestIndex(): number {
    return this.currentQuestIndex;
  }

  public completeCurrentQuest() {
    if (this.currentQuestIndex < QUESTS.length) {
      QUESTS[this.currentQuestIndex].isCompleted = true;
      if (this.currentQuestIndex < QUESTS.length - 1) {
        this.currentQuestIndex += 1;
      }
      this.saveState();
      this.notify();
    }
  }

  public skipCurrentQuest() {
    this.completeCurrentQuest();
  }

  public resetQuests() {
    this.currentQuestIndex = 0;
    QUESTS.forEach((q) => (q.isCompleted = false));
    this.saveState();
    this.notify();
  }

  public checkPlayerPosition(playerPos: THREE.Vector3) {
    const quest = this.getCurrentQuest();
    if (quest && !quest.isCompleted) {
      const dist = playerPos.distanceTo(quest.targetPos);
      if (dist <= quest.targetRadius) {
        // Automatically check if quest completion condition is reached by proximity
        if (this.currentQuestIndex === 0 && dist < 4) {
          // Completed step 1
          this.completeCurrentQuest();
        } else if (this.currentQuestIndex === 1 && dist < quest.targetRadius) {
          // Reached stage
          this.completeCurrentQuest();
        }
      }
    }
  }

  public subscribe(listener: (quest: Quest, allQuests: Quest[]) => void): () => void {
    this.listeners.add(listener);
    listener(this.getCurrentQuest(), this.getAllQuests());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const curr = this.getCurrentQuest();
    const all = this.getAllQuests();
    this.listeners.forEach((fn) => fn(curr, all));
  }

  private loadState() {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(`baichoi_quest_${this.mode}`);
      if (raw !== null) {
        const idx = parseInt(raw, 10);
        if (!isNaN(idx) && idx >= 0 && idx < QUESTS.length) {
          this.currentQuestIndex = idx;
          for (let i = 0; i < idx; i++) {
            QUESTS[i].isCompleted = true;
          }
        }
      }
    } catch {
      // Ignore
    }
  }

  private saveState() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`baichoi_quest_${this.mode}`, this.currentQuestIndex.toString());
    } catch {
      // Ignore
    }
  }
}
