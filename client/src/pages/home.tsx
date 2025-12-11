import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Globe, Layout, Palette, Code, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Navigation */}
      <nav className="border-b border-border/40 backdrop-blur-sm sticky top-0 z-50 bg-background/80">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl">
            <div className="w-8 h-8 bg-primary text-primary-foreground flex items-center justify-center rounded-lg">
              日
            </div>
            <span>Replit Design</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">ホーム</a>
            <a href="#" className="hover:text-foreground transition-colors">機能</a>
            <a href="#" className="hover:text-foreground transition-colors">ショーケース</a>
            <a href="#" className="hover:text-foreground transition-colors">ドキュメント</a>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="hidden sm:flex">ログイン</Button>
            <Button size="sm">登録する</Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative py-24 lg:py-32 px-4 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
        <div className="container mx-auto text-center max-w-4xl">
          <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 mb-6">
            ✨ 日本語対応完了
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            日本語での開発を、<br/>
            かつてないスピードで。
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            Replit Design Agentは日本語のプロンプトを完全に理解します。<br/>
            美しいUI、機能的なコンポーネント、洗練されたデザインシステムを、<br/>
            あなたの言葉だけで構築しましょう。
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="例: モダンなダッシュボードを作って" 
                className="pl-9 h-12 bg-background/50 backdrop-blur border-primary/20 focus-visible:ring-primary/30"
              />
            </div>
            <Button size="lg" className="h-12 px-8 font-medium">
              生成する <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">主な機能</h2>
            <p className="text-muted-foreground">開発プロセスを加速する強力なツールセット</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <Globe className="h-6 w-6" />,
                title: "多言語サポート",
                desc: "日本語を含む多言語での指示を正確に理解し、コードに変換します。"
              },
              {
                icon: <Layout className="h-6 w-6" />,
                title: "レスポンシブ",
                desc: "あらゆるデバイスで美しく表示されるレイアウトを自動的に生成します。"
              },
              {
                icon: <Palette className="h-6 w-6" />,
                title: "デザインシステム",
                desc: "一貫性のある色、タイポグラフィ、スペーシングを自動適用します。"
              },
              {
                icon: <Code className="h-6 w-6" />,
                title: "クリーンなコード",
                desc: "保守性が高く、読みやすいReact/Tailwindコードを出力します。"
              }
            ].map((feature, i) => (
              <Card key={i} className="bg-background border-none shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="h-12 w-12 rounded-lg bg-primary/5 flex items-center justify-center text-primary mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border/40">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>© 2025 Replit Design. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}