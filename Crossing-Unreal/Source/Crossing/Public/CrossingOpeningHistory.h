#pragma once
namespace CrossingOpeningHistory {
constexpr int Count=12;
struct Node { int parent; int choice; const char* label; int column; int row; };
inline constexpr Node Nodes[]={
 {-1,-1,"Farm",0,2},{0,0,"Canal",1,2},{1,0,"Desert",2,2},{0,1,"Home",1,0},
 {2,0,"City entry",3,1},{2,1,"Arrest",3,3},{5,0,"Prison",4,3},{4,0,"Court",4,1},
 {7,0,"Royal status",5,0},{7,1,"Coronation",5,1},{6,0,"Escape route",5,3},{6,1,"Stay route",5,4}
};
constexpr bool ValidStage(int s){return s>=0&&s<Count;}
constexpr int Next(int s,int choice){if(!ValidStage(s)||choice<0||choice>1)return -1;for(int i=1;i<Count;++i)if(Nodes[i].parent==s&&Nodes[i].choice==choice)return i;return -1;}
constexpr bool Visited(int current,int node){if(!ValidStage(current)||!ValidStage(node))return false;for(int i=current;i>=0;i=Nodes[i].parent)if(i==node)return true;return false;}
enum class Status { Hidden, Alternative, Available, Visited, Current };
constexpr Status State(int current,int node){if(!ValidStage(current)||!ValidStage(node))return Status::Hidden;if(current==node)return Status::Current;if(Visited(current,node))return Status::Visited;const int parent=Nodes[node].parent;return parent==current?Status::Available:Visited(current,parent)?Status::Alternative:Status::Hidden;}
constexpr unsigned DialogueAt(int node,unsigned mask){return mask&(node==2?1u:node==4?4u:node==6?10u:0u);}
constexpr unsigned TrialAt(int node,unsigned mask){return mask&(node==2?1u:node==4?2u:node==6?4u:node==7?8u:0u);}
constexpr bool CourtRecognition(int stage,unsigned memory,unsigned trials){return (stage==7||stage==8)&&(memory&4u)&&(trials&2u);}
constexpr bool YamenPrepared(int stage,unsigned memory,unsigned trials){return (stage==10||stage==11)&&(memory&8u)&&(trials&4u);}
}
