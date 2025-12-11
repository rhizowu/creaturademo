import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight } from "lucide-react";
import FluidCanvas from "@/components/FluidCanvas";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-background text-foreground font-sans overflow-hidden">
      {/* Background Canvas */}
      <FluidCanvas />

      {/* Content Overlay */}
      <div className="relative z-10 pointer-events-none">
        {/* Navigation */}
        <nav className="border-b border-white/10 backdrop-blur-md sticky top-0">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-2 font-bold text-xl text-white">
              <div className="w-8 h-8 bg-white/20 backdrop-blur text-white flex items-center justify-center rounded-lg border border-white/20">
                日
              </div>
              <span>Replit Design</span>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm font-medium text-white/70">
              <a href="#" className="hover:text-white transition-colors">ホーム</a>
              <a href="#" className="hover:text-white transition-colors">機能</a>
              <a href="#" className="hover:text-white transition-colors">ショーケース</a>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="hidden sm:flex text-white hover:bg-white/10 hover:text-white">ログイン</Button>
              <Button size="sm" className="bg-white text-black hover:bg-white/90">登録する</Button>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="py-24 lg:py-32 px-4">
          <div className="container mx-auto text-center max-w-4xl pointer-events-auto">
            <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur mb-6">
              WebGL & Shader Demo
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 text-white drop-shadow-lg">
              有機的なデジタル体験
            </h1>
            <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed drop-shadow-md">
              マウスを動かして、背景の流体シェーダーとインタラクションしてください。<br/>
              React Three FiberとGLSLを使用し、Zigなしでも同様の表現が可能です。
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="h-12 px-8 font-medium bg-white text-black hover:bg-white/90 shadow-xl">
                体験する <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>

        {/* Floating Cards */}
        <section className="py-20">
          <div className="container mx-auto px-4 pointer-events-auto">
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  title: "WebGL (Three.js)",
                  desc: "GPUアクセラレーションを使用した高速なグラフィック描画。"
                },
                {
                  title: "GLSL Shaders",
                  desc: "フラグメントシェーダーによるピクセル単位の高度な制御。"
                },
                {
                  title: "React Integration",
                  desc: "宣言的なコンポーネントとして3Dシーンを構築。"
                }
              ].map((feature, i) => (
                <Card key={i} className="bg-white/10 backdrop-blur-md border-white/20 text-white shadow-lg hover:bg-white/20 transition-colors">
                  <CardContent className="pt-6">
                    <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                    <p className="text-sm text-white/70 leading-relaxed">
                      {feature.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}