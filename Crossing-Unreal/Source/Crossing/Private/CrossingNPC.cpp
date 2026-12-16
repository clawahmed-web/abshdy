#include "CrossingNPC.h"
#include "CrossingCivilianPolicy.h"
#include "CrossingOpeningPresentationPolicy.h"
#include "EngineUtils.h"
#include "AIController.h"
#include "BehaviorTree/BehaviorTree.h"
#include "NavigationSystem.h"
#include "NavigationPath.h"
#include "CrossingOpeningReactions.h"
#include "CrossingOpeningSchedule.h"
#include "CrossingOpeningGameMode.h"
#include "Engine/World.h"
#include "CollisionQueryParams.h"
#include "CollisionShape.h"
#include "CrossingAppearanceProfile.h"
#include "Animation/AnimBlueprintGeneratedClass.h"
#include "Animation/AnimInstance.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Pawn.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"
ACrossingNPC::ACrossingNPC(){
 PrimaryActorTick.bCanEverTick=true;
 PrimaryActorTick.bStartWithTickEnabled=false;
 AutoPossessAI=EAutoPossessAI::Disabled;
 AIControllerClass=AAIController::StaticClass();
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
 Body=CreateDefaultSubobject<USkeletalMeshComponent>(TEXT("Body"));
 Body->SetupAttachment(RootComponent);Body->SetCollisionEnabled(ECollisionEnabled::NoCollision);Body->SetCanEverAffectNavigation(false);
 Nameplate=CreateDefaultSubobject<UTextRenderComponent>(TEXT("Name"));
 Nameplate->SetupAttachment(RootComponent);Nameplate->SetRelativeLocation(FVector(0,0,195));
 Nameplate->SetHorizontalAlignment(EHTA_Center);Nameplate->SetWorldSize(24.f);
 Nameplate->SetTextRenderColor(FColor(255,220,90));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Cube(TEXT("/Engine/BasicShapes/Cube.Cube"));
 static ConstructorHelpers::FObjectFinder<UStaticMesh> Sphere(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
 const FVector Positions[]={FVector(0,0,155),FVector(0,0,110),FVector(0,-25,105),FVector(0,25,105),FVector(0,-11,40),FVector(0,11,40)};
 const FVector Scales[]={FVector(.30,.27,.30),FVector(.25,.40,.55),FVector(.15,.15,.58),FVector(.15,.15,.58),FVector(.18,.18,.76),FVector(.18,.18,.76)};
 for(int32 I=0;I<6;++I){
  auto* Part=CreateDefaultSubobject<UStaticMeshComponent>(FName(*FString::Printf(TEXT("Proxy%d"),I)));
  Part->SetupAttachment(RootComponent);Part->SetStaticMesh(I==0?Sphere.Object:Cube.Object);
  Part->SetRelativeLocation(Positions[I]);Part->SetRelativeScale3D(Scales[I]);
  Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);Part->SetCanEverAffectNavigation(false);ProxyParts.Add(Part);
 }
}
void ACrossingNPC::BeginPlay(){
 Super::BeginPlay();
 Home=GetActorLocation();
 SetActorTickEnabled(bEnablePatrol&&PatrolOffsets.Num()>0);
 Nameplate->SetText(FText::FromName(CharacterId));
 if(Profile)ApplyProfile(Profile);
 else if(Body->GetSkeletalMeshAsset())for(const auto& Part:ProxyParts)Part->SetVisibility(false);
}
void ACrossingNPC::ConfigureOpeningBehavior(UBehaviorTree* Tree){
 if(!Tree||GetController()||!HasAuthority())return;
 SpawnDefaultController();
 if(auto* AI=Cast<AAIController>(GetController())){
  bOwnOpeningController=true;
  if(!AI->RunBehaviorTree(Tree)){
   AI->UnPossess();AI->Destroy();bOwnOpeningController=false;
   UE_LOG(LogTemp,Warning,TEXT("Opening civilian behavior tree failed; native routine retained"));
  }
 }
}
void ACrossingNPC::EndPlay(const EEndPlayReason::Type Reason){
 if(bOwnOpeningController)if(auto* AI=Cast<AAIController>(GetController())){
  AI->UnPossess();AI->Destroy();
 }
 Super::EndPlay(Reason);
}
bool ACrossingNPC::HoldOpeningRoutine(float Seconds){
 if(!bOpeningReaction||OpeningMood==static_cast<uint8>(CrossingOpeningReactions::Mood::Dormant)||!FMath::IsFinite(Seconds))return false;
 RoutineHold=CrossingCivilianPolicy::Hold(Seconds);return true;
}
void ACrossingNPC::ResetRoutinePath(){
 RoutinePath.Reset();RoutinePathIndex=0;PathRetry=0.f;bUsingNavPath=false;bOpeningPathBlocked=false;
}
FVector ACrossingNPC::ResolveRoutineWaypoint(const FVector& Before,const FVector& Goal,float DeltaSeconds){
 using namespace CrossingCivilianPolicy;
 PathRetry=FMath::Max(0.f,PathRetry-FMath::Max(0.f,DeltaSeconds));
 if(!LastRoutineGoal.Equals(Goal,5.f)){ResetRoutinePath();LastRoutineGoal=Goal;}
 if(FVector::DistSquared2D(Before,Goal)<FMath::Square(5.f)){ResetRoutinePath();return Before;}
 auto* Nav=FNavigationSystem::GetCurrent<UNavigationSystemV1>(GetWorld());
 if(!Nav){bUsingNavPath=false;bOpeningPathBlocked=false;return Goal;}
 if(PathRetry<=0.f){
  RoutinePath.Reset();RoutinePathIndex=0;bUsingNavPath=false;bOpeningPathBlocked=false;
  FNavLocation Start,End;
  const FVector Extent(45,45,100);
  if(!Nav->ProjectPointToNavigation(Before,Start,Extent)){
   // A blank prototype map may have no navigation data. Retain the existing swept local routine.
   PathRetry=Retry(false);return Goal;
  }
  if(!Nav->ProjectPointToNavigation(Goal,End,Extent)){
   bOpeningPathBlocked=true;PathRetry=Retry(true);return Before;
  }
  const auto* Path=UNavigationSystemV1::FindPathToLocationSynchronously(this,Start.Location,End.Location);
  bool bLocal=true;
  if(Path)for(const auto& P:Path->PathPoints)
   if(!LocalPoint(FVector::DistSquared2D(P,Home))||FMath::Abs(P.Z-Home.Z)>45.f){bLocal=false;break;}
  if(!Path||!UsePath(Path->IsValid()&&!Path->IsPartial(),Path->PathPoints.Num(),bLocal)){
   bOpeningPathBlocked=true;PathRetry=Retry(true);return Before;
  }
  RoutinePath=Path->PathPoints;RoutinePathIndex=1;bUsingNavPath=true;PathRetry=Retry(false);
 }
 if(bOpeningPathBlocked)return Before;
 if(!bUsingNavPath)return Goal;
 while(RoutinePath.IsValidIndex(RoutinePathIndex)&&FVector::DistSquared2D(Before,RoutinePath[RoutinePathIndex])<FMath::Square(6.f))++RoutinePathIndex;
 if(!RoutinePath.IsValidIndex(RoutinePathIndex))return Before;
 const auto& Waypoint=RoutinePath[RoutinePathIndex];
 return FVector(Waypoint.X,Waypoint.Y,Home.Z);
}
bool ACrossingNPC::ApplyProfile(UCrossingAppearanceProfile* NewProfile){
 if(!NewProfile)return false;
 USkeletalMesh* Mesh=nullptr;TSubclassOf<UAnimInstance> Animation;FString Error;
 if(!NewProfile->ResolveForRole(CharacterId,Mesh,Animation,Error)){
  UE_LOG(LogTemp,Warning,TEXT("NPC profile %s rejected: %s"),*CharacterId.ToString(),*Error);return false;
 }
 Body->SetSkeletalMesh(Mesh);Body->SetAnimInstanceClass(Animation.Get());
 Body->SetRelativeTransform(NewProfile->MeshTransform);Body->SetForcedLOD(NewProfile->ForcedLOD);
 for(const auto& Part:ProxyParts)Part->SetVisibility(false);
 Profile=NewProfile;return true;
}
void ACrossingNPC::ReactToMarket(EMarketStage Stage){
 MarketStage=Stage;GestureTime=0.f;
 const bool bSelected=(Stage==EMarketStage::MeetYemen&&CharacterId==TEXT("Yemen"))||(Stage==EMarketStage::MeetAseel&&CharacterId==TEXT("Aseel"));
 Nameplate->SetTextRenderColor(bSelected?FColor::Green:FColor(255,220,90));
 for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
 SetActorTickEnabled(Stage==EMarketStage::Decision||bSelected||(Stage==EMarketStage::Arrival&&bEnablePatrol&&PatrolOffsets.Num()>0));
 OnMarketReaction(Stage);
}
void ACrossingNPC::SetOpeningReaction(uint8 Mood,float LateralOffset){
 if(bOpeningReaction&&OpeningMood==Mood&&FMath::IsNearlyEqual(OpeningOffset,LateralOffset))return;
 bOpeningReaction=true;OpeningMood=Mood;OpeningOffset=FMath::Clamp(LateralOffset,-35.f,35.f);
 GestureTime=0.f;RoutineHold=0.f;bOpeningPlayerNear=false;ResetRoutinePath();
 const auto Reaction=static_cast<CrossingOpeningReactions::Mood>(OpeningMood);
 const bool bDormant=Reaction==CrossingOpeningReactions::Mood::Dormant;
 Nameplate->SetTextRenderColor(Reaction==CrossingOpeningReactions::Mood::Wary?FColor(255,140,90):Reaction==CrossingOpeningReactions::Mood::Trusted?FColor::Green:Reaction==CrossingOpeningReactions::Mood::Welcoming?FColor(100,210,255):FColor(255,220,90));
 for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
 if(bDormant){SetActorLocation(Home);SetActorRotation(FRotator(0,180,0));ActualSpeed=0.f;CivilianState=0;}
 SetActorTickEnabled(!bDormant);
}
void ACrossingNPC::UpdateOpeningReaction(float DeltaSeconds){
 using CrossingOpeningReactions::Mood;
 const auto Reaction=static_cast<Mood>(OpeningMood);
 const auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0);
 bOpeningPlayerNear=Pawn&&CrossingOpeningPresentationPolicy::Nearby(bOpeningPlayerNear,FVector::DistSquared2D(Pawn->GetActorLocation(),GetActorLocation()));
 const bool bNear=bOpeningPlayerNear;
 const FVector Before=GetActorLocation();
 // A demo day lasts 120 real seconds. Player proximity takes priority over the routine.
 namespace Schedule=CrossingOpeningSchedule;
 const auto ScheduleRole=CharacterId==TEXT("Traveller")?Schedule::Role::Traveller:CharacterId==TEXT("GuardWest")||CharacterId==TEXT("GuardEast")?Schedule::Role::Guard:CharacterId==TEXT("Yamen")?Schedule::Role::Yamen:CharacterId==TEXT("King")?Schedule::Role::King:Schedule::Role::Other;
 const auto* OpeningGM=GetWorld()->GetAuthGameMode<ACrossingOpeningGameMode>();
 const int Minute=OpeningGM?OpeningGM->GetOpeningMinute():480;
 const bool bPaused=OpeningGM&&(OpeningGM->IsOpeningMenu()||OpeningGM->IsOpeningCinematic()||OpeningGM->IsOpeningMapOpen()||OpeningGM->IsOpeningSettingsOpen());
 if(bPaused){ActualSpeed=0.f;CivilianState=0;for(const auto& Part:ProxyParts)if(IsValid(Part))Part->SetRelativeRotation(FMath::RInterpTo(Part->GetRelativeRotation(),FRotator::ZeroRotator,DeltaSeconds,6.f));return;}
 RoutineHold=FMath::Max(0.f,RoutineHold-FMath::Max(0.f,DeltaSeconds));
 const float Offset=static_cast<float>(Schedule::Target(ScheduleRole,Minute,bNear,FMath::RoundToInt(OpeningOffset),CharacterId==TEXT("GuardWest")));
 const FVector Goal=Home+FVector(0,Offset,0);
 const FVector Target=RoutineHold>0.f?Before:ResolveRoutineWaypoint(Before,Goal,DeltaSeconds);
 const FVector Next=FMath::VInterpConstantTo(Before,Target,FMath::Clamp(DeltaSeconds,0.f,.1f),40.f);
 CivilianState=static_cast<int32>(CrossingCivilianPolicy::Select(false,false,RoutineHold>0.f,bNear,!Before.Equals(Goal,5.f),bOpeningPathBlocked));
 if(!Before.Equals(Next,.1f)){
  const bool bPlayerBlocks=Pawn&&Schedule::AvoidPlayer(FVector::DistSquared2D(Pawn->GetActorLocation(),Before),FVector::DistSquared2D(Pawn->GetActorLocation(),Next));
  FCollisionQueryParams Query(SCENE_QUERY_STAT(OpeningNPCMovement),false,this);
  if(Pawn)Query.AddIgnoredActor(Pawn);
  FCollisionObjectQueryParams Objects;Objects.AddObjectTypesToQuery(ECC_WorldStatic);Objects.AddObjectTypesToQuery(ECC_WorldDynamic);
  FHitResult Hit;
  const FVector Lift(0,0,75);
  const bool bObstacle=GetWorld()->SweepSingleByObjectType(Hit,Before+Lift,Next+Lift,FQuat::Identity,Objects,FCollisionShape::MakeSphere(22.f),Query);
  bool bNeighbourBlocks=false;
  for(TActorIterator<ACrossingNPC> It(GetWorld());It;++It){
   const auto* Other=*It;
   if(!IsValid(Other)||Other==this||Other->IsActorBeingDestroyed())continue;
   const FVector P=Other->GetActorLocation();
   if(CrossingOpeningPresentationPolicy::AvoidNeighbour(FVector::DistSquared2D(Before,P),FVector::DistSquared2D(Next,P),P.Z-Before.Z)){bNeighbourBlocks=true;break;}
  }
  if(!bPlayerBlocks&&!bObstacle&&!bNeighbourBlocks)SetActorLocation(Next);
  else if(bObstacle){RoutinePath.Reset();bUsingNavPath=false;bOpeningPathBlocked=true;PathRetry=CrossingCivilianPolicy::Retry(true);CivilianState=static_cast<int32>(CrossingCivilianPolicy::State::Wait);}
  else CivilianState=static_cast<int32>(CrossingCivilianPolicy::State::Wait);
 }
 ActualSpeed=DeltaSeconds>0.f?FVector::Dist2D(Before,GetActorLocation())/DeltaSeconds:0.f;
 if(ActualSpeed>1.f&&!bNear){
  const FVector Delta=GetActorLocation()-Before;
  SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,4.f));
 }else if(bNear){
  const FVector Delta=Pawn->GetActorLocation()-GetActorLocation();
  if(Delta.SizeSquared2D()>1.f)SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,4.f));
 }
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  GestureTime+=DeltaSeconds;
  WalkPhase+=DeltaSeconds*6.f;
  const float Swing=FMath::Sin(WalkPhase)*22.f*FMath::Clamp(ActualSpeed/40.f,0.f,1.f);
  const float Gesture=bNear&&RoutineHold<=0.f&&Reaction!=Mood::Neutral?FMath::Sin(GestureTime*3.f)*(Reaction==Mood::Trusted?15.f:8.f):0.f;
  const float Arm=ActualSpeed>1.f?Swing:Gesture;
  ProxyParts[2]->SetRelativeRotation(FRotator(Arm,0,0));
  ProxyParts[3]->SetRelativeRotation(FRotator(-Arm,0,0));
  ProxyParts[4]->SetRelativeRotation(FRotator(-Swing,0,0));
  ProxyParts[5]->SetRelativeRotation(FRotator(Swing,0,0));
 }
}
void ACrossingNPC::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 if(bOpeningReaction){UpdateOpeningReaction(DeltaSeconds);return;}
 if(MarketStage==EMarketStage::Arrival&&bEnablePatrol&&PatrolOffsets.Num()>0){UpdatePatrol(DeltaSeconds);return;}
 ActualSpeed=0.f;
 if(auto* Pawn=UGameplayStatics::GetPlayerPawn(this,0)){
  const FVector Delta=Pawn->GetActorLocation()-GetActorLocation();
  if(Delta.SizeSquared2D()<FMath::Square(1000.f)&&Delta.SizeSquared2D()>1.f){
   SetActorRotation(FMath::RInterpTo(GetActorRotation(),FRotator(0,Delta.Rotation().Yaw,0),DeltaSeconds,5.f));
  }
 }
 GestureTime+=DeltaSeconds;
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  const float Angle=FMath::Sin(GestureTime*4.f)*18.f;
  ProxyParts[2]->SetRelativeRotation(FRotator(Angle,0,0));
  ProxyParts[3]->SetRelativeRotation(FRotator(-Angle,0,0));
 }
 if(MarketStage!=EMarketStage::Decision&&GestureTime>2.f){
  for(const auto& Part:ProxyParts)Part->SetRelativeRotation(FRotator::ZeroRotator);
  SetActorTickEnabled(false);
 }
}

void ACrossingNPC::ConfigurePatrol(const TArray<FVector>& Offsets){
 PatrolOffsets=Offsets;PatrolIndex=0;WaitRemaining=0.f;
 Home=GetActorLocation();bEnablePatrol=Offsets.Num()>0;
 SetActorTickEnabled(bEnablePatrol&&MarketStage==EMarketStage::Arrival);
}
void ACrossingNPC::UpdatePatrol(float DeltaSeconds){
 ActualSpeed=0.f;
 if(WaitRemaining>0.f){WaitRemaining=FMath::Max(0.f,WaitRemaining-DeltaSeconds);}
 else{
  const FVector Offset=PatrolOffsets[PatrolIndex];
  const FVector Target=Home+FVector(Offset.X,Offset.Y,0.f);
  const FVector Delta=Target-GetActorLocation();
  if(Delta.SizeSquared2D()<FMath::Square(8.f)){PatrolIndex=(PatrolIndex+1)%PatrolOffsets.Num();WaitRemaining=DwellSeconds;}
  else{
   const FVector Direction=Delta.GetSafeNormal2D();
   const float Step=FMath::Min(static_cast<float>(Delta.Size2D()),PatrolSpeed*DeltaSeconds);
   // Only for authored clear, flat prototype waypoints. Not a navigation mesh.
   FHitResult Hit;
   const FVector Before=GetActorLocation();
   SetActorLocation(Before+Direction*Step,true,&Hit);
   ActualSpeed=DeltaSeconds>0.f?FVector::Dist2D(Before,GetActorLocation())/DeltaSeconds:0.f;
   SetActorRotation(FMath::RInterpTo(GetActorRotation(),Direction.Rotation(),DeltaSeconds,5.f));
   if(Hit.bBlockingHit){PatrolIndex=(PatrolIndex+1)%PatrolOffsets.Num();WaitRemaining=DwellSeconds;}
  }
 }
 if(!Body->GetSkeletalMeshAsset()&&ProxyParts.Num()==6){
  WalkPhase+=DeltaSeconds*6.f;
  const float Swing=FMath::Sin(WalkPhase)*22.f*FMath::Clamp(ActualSpeed/FMath::Max(PatrolSpeed,1.f),0.f,1.f);
  ProxyParts[2]->SetRelativeRotation(FRotator(Swing,0,0));ProxyParts[3]->SetRelativeRotation(FRotator(-Swing,0,0));
  ProxyParts[4]->SetRelativeRotation(FRotator(-Swing,0,0));ProxyParts[5]->SetRelativeRotation(FRotator(Swing,0,0));
 }
}
