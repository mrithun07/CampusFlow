import { useState } from 'react';
import { Building2, CheckCircle2, Save, UserCircle2 } from 'lucide-react';
import {
  getGenderForHostel,
  getHostelsByGender,
  HOSTEL_GENDERS,
  UNIVERSITY_META,
} from '../../data/constants';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const initialGender =
    user?.gender || getGenderForHostel(user?.hostelBlock) || 'boys';
  const [gender, setGender] = useState(initialGender);
  const [hostelBlock, setHostelBlock] = useState(() => {
    const valid = getHostelsByGender(initialGender);
    return valid.some((b) => b.name === user?.hostelBlock)
      ? user.hostelBlock
      : valid[0].name;
  });
  const [floor, setFloor] = useState(user?.floor || '');
  const [roomNumber, setRoomNumber] = useState(user?.roomNumber || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const filteredHostels = getHostelsByGender(gender);

  const handleGenderChange = (nextGender) => {
    setGender(nextGender);
    const nextList = getHostelsByGender(nextGender);
    if (!nextList.some((b) => b.name === hostelBlock)) {
      setHostelBlock(nextList[0]?.name || '');
    }
  };

  const handleSave = (event) => {
    event.preventDefault();
    updateUserProfile({
      gender,
      hostelBlock,
      blockCode: hostelBlock,
      floor: floor.trim() || 'Unspecified Floor',
      roomNumber: roomNumber.trim(),
      phone: phone.trim(),
    });
    showToast({
      title: 'Hostel room configuration saved',
      description: `Updated to ${hostelBlock} (${gender === 'boys' ? 'Boys' : 'Girls'}) · Room ${roomNumber.trim()}.`,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <section className="cf-card rounded-3xl p-6 lg:col-span-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-sky-500 text-xl font-extrabold text-white shadow-md shadow-blue-600/25">
            {user?.initials}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0B1530]">{user?.name}</h2>
            <p className="text-xs font-semibold text-slate-600">{user?.department}</p>
            <span className="mt-1.5 inline-block rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-800">
              {user?.code}
            </span>
          </div>
        </div>

        <dl className="mt-6 space-y-3 border-t border-blue-200/70 pt-5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">University</dt>
            <dd className="font-bold text-[#0B1530]">{UNIVERSITY_META.name}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Email</dt>
            <dd className="font-mono text-slate-700">{user?.email}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Hostel Category</dt>
            <dd className="font-bold text-[#0B1530]">
              {gender === 'boys' ? 'Boys Hostel' : 'Girls Hostel'}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Assigned Block</dt>
            <dd className="font-bold text-blue-700">{user?.hostelBlock}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-medium text-slate-500">Current Room & Floor</dt>
            <dd className="font-mono font-bold text-[#0B1530]">
              {user?.roomNumber} ({user?.floor})
            </dd>
          </div>
        </dl>

        <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
          <p className="flex items-center gap-1.5 font-bold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Auto-Synced Across CampusFlow
          </p>
          <p className="mt-1 text-[11px] text-emerald-800">
            Updating your gender category, hostel block, floor, or room automatically
            configures complaint forms and dashboards.
          </p>
        </div>
      </section>

      <section className="cf-card rounded-3xl p-6 lg:col-span-7">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h3 className="text-lg font-extrabold text-[#0B1530]">
            Configure Hostel Block & Room Information
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Select Boys or Girls to filter valid Woxsen University hostels. Floor and room numbers
          are fully configurable.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-bold text-[#0B1530]">
                Hostel Gender Category
              </span>
              <div className="grid grid-cols-2 gap-2">
                {HOSTEL_GENDERS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGenderChange(g.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      gender === g.id
                        ? 'border-blue-600 bg-blue-100 text-blue-900 ring-2 ring-blue-500/20'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-blue-400'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="prof-block"
                className="mb-1.5 block text-xs font-bold text-[#0B1530]"
              >
                Woxsen Hostel Block ({gender === 'boys' ? '5 Boys' : '7 Girls'})
              </label>
              <select
                id="prof-block"
                value={hostelBlock}
                onChange={(e) => setHostelBlock(e.target.value)}
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                {filteredHostels.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-floor"
                className="mb-1.5 block text-xs font-bold text-[#0B1530]"
              >
                Floor (Configurable)
              </label>
              <input
                id="prof-floor"
                type="text"
                required
                minLength={1}
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder="e.g., 3rd Floor or Ground Floor"
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="prof-room"
                className="mb-1.5 block text-xs font-bold text-[#0B1530]"
              >
                Room Number (Configurable)
              </label>
              <input
                id="prof-room"
                type="text"
                required
                minLength={1}
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g., 314"
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="prof-phone"
                className="mb-1.5 block text-xs font-bold text-[#0B1530]"
              >
                Contact Mobile
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="cf-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-blue-200/70 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <UserCircle2 className="h-4 w-4" aria-hidden="true" />
              Saved to profile
            </span>
            <button
              type="submit"
              className="cf-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Room Settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
