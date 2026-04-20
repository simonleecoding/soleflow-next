
import { AppState, Client, GoalCard, Project, Record, Tag } from '../types';

const COLORS = {
    GAIN: '#789c8a', // Sage
    LOSS: '#fb7185', // Rose
    BRAND: '#d68c76', // Terracotta
    NEUTRAL: '#a8a29e', // Stone
};

export const generateRichSeedData = (): AppState => {
    const today = new Date();
    
    const getDate = (offsetDays: number) => {
        const d = new Date(today);
        d.setDate(today.getDate() + offsetDays);
        return d.toISOString().slice(0, 10);
    };

    const getMonthStart = (offsetMonths: number) => {
        const d = new Date(today.getFullYear(), today.getMonth() + offsetMonths, 1);
        return d.toISOString().slice(0, 10);
    };
    const getMonthEnd = (offsetMonths: number) => {
        const d = new Date(today.getFullYear(), today.getMonth() + offsetMonths + 1, 0);
        return d.toISOString().slice(0, 10);
    };

    // 1. Clients
    const c1 = crypto.randomUUID(); const c2 = crypto.randomUUID(); const c3 = crypto.randomUUID(); 
    const c4 = crypto.randomUUID(); const c5 = crypto.randomUUID();

    const demoClients: Client[] = [
      { id: c1, name: '綠野植栽設計', contactInfo: 'Line: @green_life', note: '重視環保材質，付款準時的好客戶。', status: 'ACTIVE' },
      { id: c2, name: '日日咖啡館', contactInfo: 'IG: @daily_cafe_tw', note: '正在洽談二店的視覺識別系統。', status: 'ACTIVE' },
      { id: c3, name: 'TechStart 新創', contactInfo: 'Email: pm@techstart.io', note: 'SaaS 產品介面設計，溝通較耗時。', status: 'ACTIVE' },
      { id: c4, name: '陳小姐 (婚禮)', contactInfo: 'Line: 0912-345-678', note: '單次喜帖插畫案件，已結案。', status: 'ARCHIVED' },
      { id: c5, name: 'StyleLab 選物', contactInfo: 'IG: @stylelab_tw', note: '長期社群圖文包月制。', status: 'ACTIVE' },
    ];

    // 2. Tags - Semantic Colors
    const demoTags: Tag[] = [
        { id: 't1', name: '專案尾款', color: COLORS.GAIN, category: 'INCOME' },
        { id: 't2', name: '訂金', color: COLORS.GAIN, category: 'INCOME' },
        { id: 't3', name: '顧問費', color: COLORS.GAIN, category: 'INCOME' },
        { id: 't4', name: '軟體訂閱', color: COLORS.LOSS, category: 'EXPENSE' },
        { id: 't5', name: '交通', color: COLORS.LOSS, category: 'EXPENSE' },
        { id: 't6', name: '交際應酬', color: COLORS.LOSS, category: 'EXPENSE' },
        { id: 't7', name: '素材授權', color: COLORS.LOSS, category: 'EXPENSE' },
    ];

    // 3. Projects
    const p1 = crypto.randomUUID(); 
    const p2 = crypto.randomUUID(); 
    const p3 = crypto.randomUUID(); 

    const demoProjects: Project[] = [
        { 
            id: p1, 
            name: '2024 春季婚禮插畫', 
            description: '為陳小姐繪製的一系列婚禮主視覺與周邊。', 
            status: 'COMPLETED', 
            startDate: getMonthStart(-2), 
            endDate: getMonthStart(-1), 
            clientId: c4, 
            createdAt: Date.now() 
        },
        { 
            id: p2, 
            name: 'TechStart 官網改版 2.0', 
            description: '全站 UI/UX 翻新，需配合前端工程師切版。', 
            status: 'ACTIVE', 
            startDate: getMonthStart(-1), 
            endDate: getMonthEnd(1), 
            clientId: c3, 
            createdAt: Date.now() 
        },
        { 
            id: p3, 
            name: '日日咖啡二店 VI 提案', 
            description: '針對新開幕的二店進行品牌識別提案。', 
            status: 'PLANNING', 
            startDate: getMonthStart(1), 
            endDate: '', 
            clientId: c2, 
            createdAt: Date.now() 
        }
    ];

    // 4. Goals
    const demoGoals: GoalCard[] = [
      { 
          id: crypto.randomUUID(), title: 'Q3 營收突破', type: 'REVENUE', targetValue: 150000, 
          startDate: getMonthStart(-2), endDate: getMonthEnd(-2), status: 'ARCHIVED', isMain: false, createdAt: Date.now() 
      },
      { 
          id: crypto.randomUUID(), title: '本月營收衝刺', type: 'REVENUE', targetValue: 120000, 
          startDate: getMonthStart(0), endDate: getMonthEnd(0), status: 'ACTIVE', isMain: true, createdAt: Date.now() 
      },
      { 
          id: crypto.randomUUID(), title: '新案成交數', type: 'COUNT', targetValue: 3, linkedTag: '訂金',
          startDate: getMonthStart(0), endDate: getMonthEnd(0), status: 'ACTIVE', isMain: false, createdAt: Date.now() 
      },
    ];

    // 5. Records
    let demoRecords: Record[] = [];
    
    // Past
    demoRecords.push({ id: crypto.randomUUID(), type: 'INCOME', amount: 30000, date: getDate(-50), category: '專案頭款', tags: ['訂金'], projectId: p1, clientId: c4, note: '婚禮插畫訂金', createdAt: Date.now() });
    demoRecords.push({ id: crypto.randomUUID(), type: 'INCOME', amount: 125000, date: getDate(-40), category: '專案尾款', tags: ['專案尾款'], projectId: p1, clientId: c4, note: '婚禮插畫結案', createdAt: Date.now() }); 
    
    demoRecords.push({ id: crypto.randomUUID(), type: 'EXPENSE', amount: 3200, date: getDate(-25), category: '軟體訂閱', tags: ['軟體訂閱'], note: 'Adobe CC 月費', createdAt: Date.now() });
    demoRecords.push({ id: crypto.randomUUID(), type: 'INCOME', amount: 15000, date: getDate(-20), category: '社群維護', tags: ['顧問費'], clientId: c5, note: 'StyleLab 包月費', createdAt: Date.now() });

    // Current
    demoRecords.push({ id: crypto.randomUUID(), type: 'INCOME', amount: 45000, date: getDate(-5), category: '網站設計費', tags: ['訂金'], projectId: p2, clientId: c3, note: 'TechStart 第二期款', createdAt: Date.now() });
    demoRecords.push({ id: crypto.randomUUID(), type: 'INCOME', amount: 15000, date: getDate(0), category: '社群維護', tags: ['顧問費'], clientId: c5, note: 'StyleLab 包月費', createdAt: Date.now() });
    
    demoRecords.push({ id: crypto.randomUUID(), type: 'EXPENSE', amount: 1500, date: getDate(-2), category: '素材購買', tags: ['素材授權'], projectId: p2, note: 'Shutterstock 圖片', createdAt: Date.now() });
    demoRecords.push({ id: crypto.randomUUID(), type: 'EXPENSE', amount: 450, date: getDate(0), category: '咖啡廳', tags: ['交際應酬'], note: '與客戶開會', clientId: c3, createdAt: Date.now() });

    return { 
        records: demoRecords, 
        clients: demoClients, 
        goalCards: demoGoals, 
        projects: demoProjects, 
        availableTags: demoTags,
        userProfile: { name: '親愛的創業者' }
    };
};
