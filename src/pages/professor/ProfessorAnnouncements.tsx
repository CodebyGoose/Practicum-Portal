import { useEffect, useState } from "react";
import { AnnouncementFeed } from "../../components/announcements/AnnouncementFeed";
import { AnnouncementComposer } from "../../components/announcements/AnnouncementComposer";
import { useApi } from "../../lib/api";

type Announcement = {
  _id: string;
  title: string;
  body: string;
  createdAt: string;
  authorId?: { name: string; role: string } | string;
};

export function ProfessorAnnouncements() {
  const api = useApi();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  async function load() {
    const data = await api<{ announcements: Announcement[] }>("/announcements");
    setAnnouncements(data.announcements ?? []);
  }

  useEffect(() => {
    void load();
  }, [api]);

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium text-ink-900">Announcements</h2>
      <AnnouncementComposer onPosted={() => void load()} />
      <AnnouncementFeed announcements={announcements} />
    </div>
  );
}