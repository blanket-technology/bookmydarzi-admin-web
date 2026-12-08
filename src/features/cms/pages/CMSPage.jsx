import { Plus } from "lucide-react";
import PageHeader from "../../../components/common/PageHeader.jsx";
import { FAQsSectionBody } from "../../support/components/FAQsSection.jsx";
import BannersSection from "../components/BannersSection.jsx";
import CMSTabBar from "../components/CMSTabBar.jsx";
import LookbookPage from "./LookbookPage.jsx";
import useCMS from "../hooks/useCMS.js";
import useBanners from "../hooks/useBanners.js";

export default function CMSPage() {
  const { activeTab, setActiveTab } = useCMS();
  // Bug fix: "Add Banner" previously only existed inside BannersSection's
  // own card, buried behind the Banners tab click - owning useBanners()
  // here lets the same openCreate trigger live in the page header
  // (visible/accessible regardless of scroll position) while
  // BannersSection still renders the modal/table from the same state.
  const banners = useBanners();

  return (
    <div className="p-3 sm:p-5 w-full min-h-screen bg-gray-100">
      <PageHeader
        title="CMS"
        subtitle="Manage customer-facing homepage content"
        actions={
          activeTab === "banners" && (
            <button
              onClick={banners.openCreate}
              className="flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl font-semibold text-sm"
            >
              <Plus size={15} /> Add Banner
            </button>
          )
        }
      />
      <CMSTabBar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="mt-4">
        {activeTab === "banners" && <BannersSection {...banners} />}
        {activeTab === "faqs" && <FAQsSectionBody />}
        {activeTab === "lookbook" && <LookbookPage />}
      </div>
    </div>
  );
}
