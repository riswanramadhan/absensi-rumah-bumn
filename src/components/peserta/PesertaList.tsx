"use client"

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Profile } from '@/types/database';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, MapPin, GraduationCap, Building2, Instagram, Briefcase } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function PesertaList() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);

  useEffect(() => {
    async function fetchProfiles() {
      const supabase = createClient();
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          // Fetch only 'peserta_magang' role to show relevant users
          .eq('role', 'peserta_magang')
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

  const filteredProfiles = profiles.filter((profile) => {
    const query = searchQuery.toLowerCase();
    return (
      profile.full_name?.toLowerCase().includes(query) ||
      profile.university?.toLowerCase().includes(query) ||
      profile.major?.toLowerCase().includes(query) ||
      profile.division?.toLowerCase().includes(query) ||
      profile.position?.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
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
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari nama, universitas, jurusan, atau divisi..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9"
        />
      </div>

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

function ProfileCard({ profile, onSelect }: { profile: Profile; onSelect: () => void }) {
  // Construct avatar URL properly if needed, usually supbase returns the public URL or relative path
  // If it's a relative path, might need to process it. Assuming full URL for now or relative if configured.
  
  return (
    <Card 
      className="group overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer border-muted/60 bg-gradient-to-b from-card to-secondary/10"
      onClick={onSelect}
    >
      <div className="aspect-square relative overflow-hidden bg-muted">
        {profile.avatar_url ? (
            <img 
              src={profile.avatar_url} 
              alt={profile.full_name}
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary text-secondary-foreground">
            <span className="text-4xl font-semibold opacity-30">
              {profile.full_name?.substring(0, 2).toUpperCase()}
            </span>
          </div>
        )}
        
        {/* Quick info overlay on hover (desktop) or always visible (mobile) if preferred. 
            Here sticking to clean look. */}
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
        </div>
      </CardContent>
    </Card>
  );
}

function ProfileDetail({ profile }: { profile: Profile }) {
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
        
        <div className="text-center space-y-1">
          <p className="text-muted-foreground font-medium">@{profile.username}</p>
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
            <p className="text-sm font-medium text-muted-foreground">Asal Kota</p>
            <p className="font-medium">{profile.address || '-'}</p>
            {/* Using address as proxy for 'Asal' since birth_place isn't always 'Current city' */}
          </div>
        </div>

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
      </div>

      {/* Footer / CTA - Maybe 'Close' button or generic info */}
      <div className="text-center text-xs text-muted-foreground pt-4">
        Bergabung sejak {new Date(profile.created_at).toLocaleDateString('id-ID', { year: 'numeric', month: 'long' })}
      </div>
    </div>
  );
}
