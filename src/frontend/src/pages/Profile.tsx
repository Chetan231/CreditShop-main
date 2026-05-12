import type { UserProfile } from "@/backend";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useLaravelActor } from "@/hooks/use-laravel-actor";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Calendar,
  CreditCard,
  Save,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  User,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

function truncatePrincipal(p: string): string {
  if (p.length <= 20) return p;
  return `${p.slice(0, 10)}…${p.slice(-8)}`;
}

type CreditTier = {
  label: string;
  color: string;
  trackClass: string;
  badgeVariant: "default" | "secondary" | "destructive" | "outline";
  badgeClass: string;
};

function getCreditTier(score: number): CreditTier {
  if (score >= 800)
    return {
      label: "Exceptional",
      color: "text-purple-600",
      trackClass: "stroke-purple-500",
      badgeVariant: "default",
      badgeClass: "bg-purple-100 text-purple-700 border-purple-200",
    };
  if (score >= 740)
    return {
      label: "Very Good",
      color: "text-blue-600",
      trackClass: "stroke-blue-500",
      badgeVariant: "default",
      badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
    };
  if (score >= 670)
    return {
      label: "Good",
      color: "text-emerald-600",
      trackClass: "stroke-emerald-500",
      badgeVariant: "default",
      badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200",
    };
  if (score >= 580)
    return {
      label: "Fair",
      color: "text-yellow-600",
      trackClass: "stroke-amber-500",
      badgeVariant: "default",
      badgeClass: "bg-yellow-100 text-yellow-700 border-yellow-200",
    };
  return {
    label: "Poor",
    color: "text-red-600",
    trackClass: "stroke-red-500",
    badgeVariant: "destructive",
    badgeClass: "bg-red-100 text-red-700 border-red-200",
  };
}

interface CreditGaugeProps {
  score: number;
}

function CreditGauge({ score }: CreditGaugeProps) {
  const tier = getCreditTier(score);
  // Score 300–850 mapped to 0–100%
  const min = 300;
  const max = 850;
  const pct = Math.min(100, Math.max(0, ((score - min) / (max - min)) * 100));

  // SVG arc gauge: half-circle
  const r = 72;
  const cx = 96;
  const cy = 96;
  const circumference = Math.PI * r; // half circle arc length
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-28">
        <svg
          width="192"
          height="110"
          viewBox="0 0 192 110"
          className="w-48 h-28"
          aria-label={`Credit score gauge: ${score}`}
          role="img"
        >
          {/* Track */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            className="stroke-muted text-muted"
          />
          {/* Progress */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            className={`${tier.trackClass} transition-[stroke-dashoffset] duration-1000 ease-in-out`}
          />
        </svg>
        {/* Score label centered */}
        <div
          className="absolute inset-x-0 flex flex-col items-center"
          style={{ bottom: 4 }}
        >
          <span
            className={`font-display text-4xl font-bold leading-none ${tier.color}`}
          >
            {score}
          </span>
          <span className="text-xs text-muted-foreground mt-0.5">of 850</span>
        </div>
      </div>
      <div className="mt-2">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border ${tier.badgeClass}`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          {tier.label}
        </span>
      </div>
    </div>
  );
}

export default function Profile() {
  const { actor, isFetching } = useLaravelActor();
  const { principal } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [editing, setEditing] = useState(false);

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["profile"],
    queryFn: async () => {
      if (!actor) throw new Error("No actor");
      return actor.getUserProfile();
    },
    enabled: !!actor && !isFetching,
  });

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setEmail(profile.email);
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.updateUserProfile(name, email);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setEditing(false);
      toast.success("Profile updated successfully!");
    },
    onError: () => toast.error("Failed to update profile"),
  });

  const creditScore = profile ? Number(profile.creditScore) : 720;
  const tier = getCreditTier(creditScore);
  const availableCredit = profile
    ? (Number(profile.availableCredit) / 100).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
    : "—";
  const totalPurchases = profile ? Number(profile.totalPurchases) : 0;
  const memberSince = profile
    ? new Date(Number(profile.memberSince) / 1_000_000).toLocaleDateString(
        "en-US",
        { year: "numeric", month: "long", day: "numeric" },
      )
    : "—";

  return (
    <Layout>
      <div
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
        data-ocid="profile.page"
      >
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">
              My Profile
            </h1>
            {principal && (
              <p
                className="text-sm text-muted-foreground font-mono mt-1"
                title={principal}
                data-ocid="profile.principal_display"
              >
                {truncatePrincipal(principal)}
              </p>
            )}
          </div>
          {/* Quick links */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              asChild
              data-ocid="profile.orders_link"
            >
              <Link to="/orders">
                <ShoppingBag className="w-4 h-4" />
                Order History
              </Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              asChild
              data-ocid="profile.cart_link"
            >
              <Link to="/cart">
                <ShoppingCart className="w-4 h-4" />
                My Cart
              </Link>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6" data-ocid="profile.loading_state">
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Credit Profile Card */}
            <Card
              className="bg-card border-border overflow-hidden"
              data-ocid="profile.credit_card"
            >
              <CardHeader className="pb-2">
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-primary" />
                  Credit Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
                  {/* Gauge */}
                  <div className="flex justify-center">
                    <CreditGauge score={creditScore} />
                  </div>

                  {/* Stats */}
                  <div className="sm:col-span-2 grid grid-cols-2 gap-4">
                    <div className="bg-muted/50 rounded-lg p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Available Credit
                      </p>
                      <p className="font-display text-2xl font-bold text-foreground">
                        ${availableCredit}
                      </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Total Purchases
                      </p>
                      <p className="font-display text-2xl font-bold text-foreground">
                        {totalPurchases}
                      </p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-4 col-span-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Credit Tier
                      </p>
                      <p
                        className={`font-display text-xl font-bold ${tier.color}`}
                      >
                        {tier.label}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Score range: {creditScore} / 850
                      </p>
                    </div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="w-4 h-4 text-primary" />
                  Member since {memberSince}
                </div>
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card data-ocid="profile.account_card">
              <CardHeader className="flex-row items-center justify-between pb-3">
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Account Information
                </CardTitle>
                {!editing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(true)}
                    data-ocid="profile.edit_button"
                  >
                    Edit
                  </Button>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-name">Full Name</Label>
                    <Input
                      id="profile-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={!editing}
                      placeholder="Your full name"
                      data-ocid="profile.name_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-email">Email Address</Label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={!editing}
                      placeholder="your@email.com"
                      data-ocid="profile.email_input"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Principal ID</Label>
                  <p className="text-xs font-mono text-muted-foreground bg-muted px-3 py-2 rounded-md break-all select-all">
                    {principal ?? "—"}
                  </p>
                </div>

                {editing && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      onClick={() => updateMutation.mutate()}
                      disabled={updateMutation.isPending}
                      className="gap-2"
                      data-ocid="profile.save_button"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {updateMutation.isPending ? "Saving…" : "Save Changes"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="gap-1.5"
                      onClick={() => {
                        setEditing(false);
                        if (profile) {
                          setName(profile.name);
                          setEmail(profile.email);
                        }
                      }}
                      data-ocid="profile.cancel_button"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
