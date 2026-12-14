#include "CrossingSceneAnchor.h"
#include "Components/SceneComponent.h"
ACrossingSceneAnchor::ACrossingSceneAnchor(){
 RootComponent=CreateDefaultSubobject<USceneComponent>(TEXT("SceneRoot"));
}
