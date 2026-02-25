interface Tab {
    id: string;
    label: string;
    count: number;
}

interface NavTabsProps {
    tabs: Tab[];
    activeTab: string;
    onTabChange: (tab: string) => void;
}

export default function NavTabs({ tabs, activeTab, onTabChange }: NavTabsProps) {
    return (
        <div className="nav-tabs">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
                    onClick={() => onTabChange(tab.id)}
                >
                    {tab.label}
                    {tab.count > 0 && <span className="nav-tab-count">{tab.count}</span>}
                </button>
            ))}
        </div>
    );
}
