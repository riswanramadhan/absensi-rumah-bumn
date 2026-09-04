"use client"

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Profile } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, MapPin, GraduationCap, Building2, Instagram, Briefcase, Crown, Shield, Phone } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { normalizeIndonesianWhatsApp, toWhatsAppChatNumber } from '@/utils/phone';

export default function PesertaList() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [selectedDivision, setSelectedDivision] = useState<string>('Semua');

  useEffect(() => {
    async function fetchProfiles() {
      const supabase = createClient();
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          // Fetch ALL users (all roles)
          .order('role', { ascending: true })
          .order('full_name', { ascending: true });

        if (error) {
          console.error('Error fetching profiles:', error);
        } else {
          setProfiles(data || []);
        }
      } catch (err) {
        console.error('Unexpected error:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchProfiles();
  }, []);

  // Get unique divisions for filter chips
  const divisions = useMemo(() => {
    const divSet = new Set<string>();
    profiles.forEach(p => {
      if (p.division) divSet.add(p.division);
    });
    return ['Semua', ...Array.from(divSet).sort()];
  }, [profiles]);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((profile) => {
      // Division filter
      if (selectedDivision !== 'Semua' && profile.division !== selectedDivision) {
        return false;
      }
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          profile.full_name?.toLowerCase().includes(query) ||
          profile.university?.toLowerCase().includes(query) ||
          profile.major?.toLowerCase().includes(query) ||
          profile.division?.toLowerCase().includes(query) ||
          profile.position?.toLowerCase().includes(query) ||
          profile.username?.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [profiles, searchQuery, selectedDivision]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-full max-w-md rounded-lg" />
        <div className="flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-24 rounded-full shrink-0" />
          ))}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col space-y-3">
              <Skeleton className="h-[250px] w-full rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari nama, username, universitas, jurusan, atau divisi..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Division Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {divisions.map((div) => (
          <button
            key={div}
            onClick={() => setSelectedDivision(div)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 border ${
              selectedDivision === div
                ? 'bg-primary text-primary-foreground border-primary shadow-md'
                : 'bg-background text-muted-foreground border-border hover:bg-muted hover:text-foreground'
            }`}
          >
            {div}
          </button>
        ))}
      </div>

      {/* Count */}
      <p className="text-sm text-muted-foreground">
        Menampilkan {filteredProfiles.length} dari {profiles.length} anggota
      </p>

      {/* Grid */}
      {filteredProfiles.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          Tidak ada peserta ditemukan.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProfiles.map((profile) => (
            <ProfileCard 
              key={profile.id} 
              profile={profile} 
              onSelect={() => setSelectedProfile(profile)} 
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Dialog open={!!selectedProfile} onOpenChange={(open) => !open && setSelectedProfile(null)}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-center">{selectedProfile?.full_name}</DialogTitle>
          </DialogHeader>
          {selectedProfile && <ProfileDetail profile={selectedProfile} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoleBadgeCard({ role }: { role: string }) {
  if (role === 'administrator_sistem') {
    return (
      <div className="absolute top-3 right-3 z-10">
        <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0 shadow-lg animate-role-glow-admin flex items-center gap-1 text-xs">
          <Shield className="h-3 w-3" />
          Administrator
        </Badge>
      </div>
    );
  }
  if (role === 'pimpinan_sistem') {
    return (
      <div className="absolute top-3 right-3 z-10">
        <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 shadow-lg animate-role-glow-pimpinan flex items-center gap-1 text-xs">
          <Crown className="h-3 w-3" />
          Pimpinan
        </Badge>
      </div>
    );
  }
  return null;
}

function ProfileCard({ profile, onSelect }: { profile: Profile; onSelect: () => void }) {
  return (
    <Card 
      className="group relative overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer border-muted/60 bg-gradient-to-b from-card to-secondary/10 hover:scale-[1.02]"
      onClick={onSelect}
    >
      {/* Role Badge */}
      <RoleBadgeCard role={profile.role} />

      <div className="aspect-square relative overflow-hidden bg-muted">
        {profile.avatar_url ? (
            <img 
              src={profile.avatar_url} 
              alt={profile.full_name}
              loading="lazy"
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary text-secondary-foreground">
            <span className="text-4xl font-semibold opacity-30">
              {profile.full_name?.substring(0, 2).toUpperCase()}
            </span>
          </div>
        )}
      </div>
      
      <CardContent className="p-4 space-y-2">
        <div>
          <h3 className="font-semibold truncate" title={profile.full_name}>{profile.full_name}</h3>
          
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
             <Briefcase className="h-3 w-3 shrink-0" />
             <span className="truncate">{profile.position || 'Peserta Magang'} - {profile.division || 'Umum'}</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
            <Building2 className="h-3 w-3 shrink-0" />
            <span className="truncate">{profile.university || 'Universitas belum diisi'}</span>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-1 pt-1">
          {profile.major && (
            <Badge variant="secondary" className="text-xs font-normal truncate max-w-full">
              {profile.major}
            </Badge>
          )}
          {profile.instagram_username && (
            <Badge variant="outline" className="text-xs font-normal">
              <Instagram className="mr-1 h-3 w-3" />
              @{profile.instagram_username.replace('@', '')}
            </Badge>
          )}
          {profile.phone && (
            <a
              href={`https://wa.me/${toWhatsAppChatNumber(profile.phone)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex max-w-full"
              aria-label={`Chat WhatsApp ${profile.full_name}`}
            >
              <Badge variant="outline" className="max-w-full text-xs font-normal text-emerald-700 hover:bg-emerald-50">
                <Phone className="mr-1 h-3 w-3 shrink-0" />
                <span className="truncate">{normalizeIndonesianWhatsApp(profile.phone)}</span>
              </Badge>
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileDetail({ profile }: { profile: Profile }) {
  const roleLabel = profile.role === 'pimpinan_sistem' 
    ? 'Pimpinan Sistem' 
    : profile.role === 'administrator_sistem' 
    ? 'Administrator Sistem' 
    : null;

  return (
    <div className="space-y-6 py-2">
      {/* Header with Avatar */}
      <div className="flex flex-col items-center space-y-4">
        <Avatar className="h-32 w-32 border-4 border-background shadow-xl">
          <AvatarImage src={profile.avatar_url || ''} className="object-cover" />
          <AvatarFallback className="text-2xl">
            {profile.full_name?.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <div className="text-center space-y-2">
          <p className="text-muted-foreground font-medium">@{profile.username}</p>
          {roleLabel && (
            <Badge className={`${
              profile.role === 'pimpinan_sistem'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0'
                : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white border-0'
            } shadow-md`}>
              {profile.role === 'pimpinan_sistem' ? <Crown className="h-3 w-3 mr-1" /> : <Shield className="h-3 w-3 mr-1" />}
              {roleLabel}
            </Badge>
          )}
          <div className="flex items-center justify-center gap-2 text-sm font-medium">
             <Badge variant="outline" className="font-normal">{profile.position || 'Peserta Magang'}</Badge>
             <Badge variant="secondary" className="font-normal">{profile.division || 'Divisi Umum'}</Badge>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid gap-4 border rounded-xl p-4 bg-muted/20">
        <div className="flex items-start gap-3">
          <Building2 className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <p className="text-sm font-medium text-muted-foreground">Instansi Pendidikan</p>
            <p className="font-medium">{profile.university || '-'}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <GraduationCap className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <p className="text-sm font-medium text-muted-foreground">Jurusan</p>
            <p className="font-medium">{profile.major || '-'}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <MapPin className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <p className="text-sm font-medium text-muted-foreground">Alamat</p>
            <p className="font-medium">{profile.address || '-'}</p>
            {/* Using address as proxy for 'Asal' since birth_place isn't always 'Current city' */}
          </div>
        </div>

        {(profile.instagram_username || profile.phone) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {profile.instagram_username && (
              <div className="flex items-start gap-3">
                <Instagram className="h-5 w-5 text-pink-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Instagram</p>
                  <a 
                    href={`https://instagram.com/${profile.instagram_username.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    @{profile.instagram_username.replace('@', '')}
                  </a>
                </div>
              </div>
            )}

            {profile.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-emerald-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">WhatsApp</p>
                  <a
                    href={`https://wa.me/${toWhatsAppChatNumber(profile.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {normalizeIndonesianWhatsApp(profile.phone)}
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer / CTA - Maybe 'Close' button or generic info */}
      <div className="text-center text-xs text-muted-foreground pt-4">
        Bergabung sejak {new Date(profile.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long' })}
      </div>
    </div>
  );
}
