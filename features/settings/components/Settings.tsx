'use client';

import { type ChangeEvent, type FC, type FormEvent, useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/hooks/useStore';
import { Share2, Upload, Trash2, Settings as SettingsIcon, Tag, Plus, X as XIconComponent, Database, User, Camera, LogOut } from 'lucide-react';
import { LegacyImport } from './LegacyImport';
import { useToast } from '@/hooks/useToast';
import { useConfirm } from '@/hooks/useConfirm';
import { TagCategory } from '@/types';
import { BentoTab } from '@/components/ui/BentoTab';
import { IS_STATIC_DEMO } from '@/lib/static-demo';

export const Settings: FC = () => {
  const { availableTags, addTag, deleteTag, exportData, importData, resetData, loadDemoData, userProfile, updateUserProfile } = useStore();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const router = useRouter();

  // The static demo has no /auth/signout handler — walk to the login screen instead.
  const handleSignOut = (e: FormEvent) => {
      if (!IS_STATIC_DEMO) return;
      e.preventDefault();
      router.push('/login');
  };
  
  // Tag State
  const [newTag, setNewTag] = useState('');
  const [activeCategory, setActiveCategory] = useState<TagCategory>('INCOME');
  
  // Profile State
  const [nameInput, setNameInput] = useState(userProfile.name);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
      setNameInput(userProfile.name);
  }, [userProfile.name]);

  const handleNameBlur = () => {
      if(nameInput.trim() !== userProfile.name) {
          updateUserProfile({ name: nameInput.trim() });
      }
  };

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 1024 * 1024 * 2) {
              showToast('圖片請小於 2MB', 'info');
              return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
              const base64 = ev.target?.result as string;
              updateUserProfile({ avatar: base64 });
          };
          reader.readAsDataURL(file);
      }
  };

  const handleRemoveAvatar = async () => {
      const ok = await confirm({
          title: '移除大頭貼？',
          confirmLabel: '移除',
          danger: true,
      });
      if (ok) updateUserProfile({ avatar: undefined });
  }

  const handleAddTag = (e: FormEvent) => {
      e.preventDefault();
      if(newTag.trim()) {
          addTag(newTag.trim(), activeCategory);
          setNewTag('');
      }
  }

  // Import Logic
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const text = ev.target?.result as string;
        if (await importData(text)) {
          showToast('資料還原成功');
        } else {
          showToast('無效的備份檔案', 'info');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleReset = async () => {
      const ok = await confirm({
          title: '清除所有資料？',
          body: '這會把所有的記錄、目標、專案、客戶與標籤一次收起，且無法復原。\n如果只是想體驗，請選取消。',
          confirmLabel: '我確定，全部清除',
          danger: true,
      });
      if (!ok) return;
      try {
          await resetData();
      } catch (err) {
          console.error('[Settings] reset failed', err);
          showToast(err instanceof Error ? err.message : '重置失敗', 'info');
      }
  };

  const handleLoadDemo = async () => {
      const ok = await confirm({
          title: '載入範例資料？',
          body: '會放入一組豐富的客戶、記錄與目標，方便你體驗系統。\n注意：會覆蓋目前的資料（若有）。',
          confirmLabel: '載入範例',
      });
      if (!ok) return;
      try {
          await loadDemoData();
          showToast('範例資料已載入，來看看吧');
      } catch (err) {
          console.error('[Settings] loadDemo failed', err);
          showToast(err instanceof Error ? err.message : '載入失敗', 'info');
      }
  };

  const getCategoryLabel = (cat: TagCategory) => {
      switch(cat) {
          case 'INCOME': return '收入標籤';
          case 'EXPENSE': return '支出標籤';
          default: return '';
      }
  };

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      <LegacyImport />
      <div className="flex items-center gap-2 mb-2">
         <SettingsIcon className="text-primary" />
         <h1 className="text-2xl font-bold text-ink serif-font">偏好設定</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Profile Settings */}
          <div className="bg-white p-6 rounded-bento shadow-soft border border-stone-100 md:col-span-2">
              <h3 className="font-bold text-ink mb-6 text-lg flex items-center gap-2">
                 <User size={18} /> 個人化設定
              </h3>
              <div className="flex flex-col md:flex-row items-center gap-8">
                  <div className="relative group cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                      <div className="w-24 h-24 rounded-full bg-stone-100 flex items-center justify-center overflow-hidden border-4 border-white shadow-sm">
                          {userProfile.avatar ? (
                              <img src={userProfile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                          ) : (
                              <User size={32} className="text-stone-300" />
                          )}
                      </div>
                      <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera size={20} className="text-white" />
                      </div>
                      <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={handleAvatarChange} />
                  </div>
                  <div className="flex-1 w-full space-y-4">
                      <div className="flex flex-col gap-1">
                          <label className="text-xs font-bold text-subtle uppercase tracking-wider">您的稱呼</label>
                          <input 
                              type="text" 
                              value={nameInput}
                              onChange={(e) => setNameInput(e.target.value)}
                              onBlur={handleNameBlur}
                              placeholder="例如：親愛的創業者"
                              className="w-full p-3 bg-stone-50 rounded-2xl outline-none focus:ring-1 focus:ring-primary font-bold text-ink"
                          />
                      </div>
                      {userProfile.avatar && (
                          <button onClick={handleRemoveAvatar} className="text-xs text-rose-400 hover:text-rose-500 font-bold flex items-center gap-1">
                              <Trash2 size={12} /> 移除大頭貼
                          </button>
                      )}
                  </div>
              </div>
          </div>

          {/* Tag Management */}
          <div className="bg-white p-6 rounded-bento shadow-soft border border-stone-100 min-h-[300px] md:col-span-2">
             <h3 className="font-bold text-ink mb-6 text-lg flex items-center gap-2">
                <Tag size={18} /> 標籤管理
             </h3>

             {/* Category Tabs */}
             <div className="mb-6">
                 <BentoTab 
                    tabs={[
                        {id: 'INCOME', label: '收入'},
                        {id: 'EXPENSE', label: '支出'}
                    ]}
                    activeTab={activeCategory}
                    onChange={(id) => setActiveCategory(id as any)}
                 />
             </div>

             <form onSubmit={handleAddTag} className="flex gap-2 mb-6">
                 <input 
                    type="text" 
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder={`新增 ${getCategoryLabel(activeCategory)}...`}
                    className="flex-1 bg-stone-50 border-none rounded-2xl px-4 py-3 text-sm outline-none focus:ring-1 focus:ring-primary font-bold text-ink"
                 />
                 <button type="submit" className="px-4 bg-stone-100 rounded-2xl hover:bg-stone-200 text-ink">
                     <Plus size={18} />
                 </button>
             </form>
             
             <div className="flex flex-wrap gap-2">
                {availableTags.filter(t => t.category === activeCategory).length > 0 ? (
                    availableTags.filter(t => t.category === activeCategory).map(tag => (
                        <div key={tag.id} className="flex items-center pl-3 pr-1 py-1.5 rounded-full text-sm border border-stone-100" style={{backgroundColor: tag.color + '20'}}>
                            <span className="mr-1 text-ink font-bold text-xs">#{tag.name}</span>
                            <div className="w-2 h-2 rounded-full mr-2" style={{backgroundColor: tag.color}}></div>
                            <button 
                                onClick={() => deleteTag(tag.id)}
                                className="p-1 rounded-full hover:bg-black/10 text-stone-400 hover:text-ink transition-colors"
                            >
                                <XIconComponent size={14} />
                            </button>
                        </div>
                    ))
                ) : (
                    <span className="text-subtle text-sm italic">此分類尚無標籤，請新增。</span>
                )}
             </div>
          </div>

          {/* Data Management */}
          <div className="bg-white p-6 rounded-bento shadow-soft border border-stone-100 md:col-span-2">
              <h3 className="font-bold text-ink mb-6 text-lg">資料維護</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-4">
                    <p className="text-xs text-subtle font-bold uppercase tracking-wider">備份與還原</p>
                     <button onClick={exportData} className="w-full py-4 border border-stone-200 rounded-2xl text-ink font-bold hover:bg-stone-50 transition-colors flex items-center justify-center gap-2">
                        <Share2 size={16} /> 備份資料 (匯出 JSON)
                     </button>
                     
                     <div className="relative">
                        <input 
                          type="file" 
                          ref={fileInputRef}
                          accept=".json"
                          onChange={handleImport}
                          className="hidden"
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full py-4 border border-stone-200 rounded-2xl text-subtle font-bold hover:bg-stone-50 transition-colors flex items-center justify-center gap-2"
                        >
                            <Upload size={16} /> 從備份還原
                        </button>
                     </div>
                 </div>

                 <div className="space-y-4">
                    <p className="text-xs text-subtle font-bold uppercase tracking-wider">帳號</p>

                    <form action="/auth/signout" method="post" onSubmit={handleSignOut}>
                        <button
                            type="submit"
                            className="w-full py-4 border border-stone-200 rounded-2xl text-stone-500 font-bold hover:bg-stone-50 hover:text-ink transition-colors flex items-center justify-center gap-2"
                        >
                            <LogOut size={16} /> 登出
                        </button>
                    </form>
                 </div>

                 <div className="space-y-4">
                    <p className="text-xs text-subtle font-bold uppercase tracking-wider">危險操作區</p>
                    
                     <button 
                        onClick={handleLoadDemo}
                        className="w-full py-4 bg-accent/10 text-yellow-700 hover:bg-accent/20 rounded-2xl transition-colors flex items-center justify-center gap-2 border border-accent/20 font-bold"
                     >
                        <Database size={16} /> 載入範例資料 (Demo)
                     </button>

                     <button 
                        onClick={handleReset}
                        className="w-full py-4 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-colors flex items-center justify-center gap-2 border border-rose-100 font-bold"
                     >
                        <Trash2 size={16} /> 清除所有資料 (重置)
                     </button>
                 </div>
              </div>
           </div>
       </div>
       
       {/* Footer Info */}
       <div className="text-center py-6">
           <p className="text-xs text-stone-300">
               SoleFlow v2.5 - 您的創業者生活配速器
           </p>
       </div>
    </div>
  );
};
