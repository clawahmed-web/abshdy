#pragma once
namespace CrossingOpeningAction {
constexpr float Clamp(float v,float lo,float hi){return v<lo?lo:v>hi?hi:v;}
struct Arena { int hp=100,target=100; float cooldown=0,guard=0,dodge=0,pulse=1.8f; bool active=false; };
constexpr bool Attack(Arena& a,bool near){if(!a.active||a.hp<=0||a.target<=0||!near||a.cooldown>0)return false;a.target=a.target>25?a.target-25:0;a.cooldown=.55f;if(a.target==0)a.active=false;return true;}
constexpr bool Guard(Arena& a){if(!a.active||a.guard>0||a.dodge>0)return false;a.guard=.8f;return true;}
constexpr bool Dodge(Arena& a){if(!a.active||a.dodge>0||a.guard>0)return false;a.dodge=.6f;return true;}
constexpr void Tick(Arena& a,float dt,bool near){if(!a.active||!(dt>0))return;dt=Clamp(dt,0,.1f);a.cooldown=Clamp(a.cooldown-dt,0,1);a.guard=Clamp(a.guard-dt,0,1);a.dodge=Clamp(a.dodge-dt,0,1);a.pulse-=dt;if(a.pulse<=0){if(near&&a.dodge<=0)a.hp=a.hp>(a.guard>0?5:20)?a.hp-(a.guard>0?5:20):0;a.pulse=1.8f;if(!a.hp)a.active=false;}}
constexpr bool Won(const Arena& a){return a.target==0&&a.hp>0;}
constexpr float Ease(float p){p=Clamp(p,0,1);return p*p*(3-2*p);}
struct Path { float horizontal,vertical; };
constexpr Path Traversal(bool climb,float t,float rise){t=Clamp(t,0,1);if(climb)return {Ease((t-.5f)*2),rise*Ease(t*2)};return {Ease(t),rise*4*t*(1-t)};}
constexpr bool SecretNear(double distance){return distance>=0&&distance<=120;}
}
