import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Recipe } from '../types/recipe';

interface IngredientsScreenProps {
  recipe: Recipe;
  onBack: () => void;
  onStartCooking: (missingIngredientNames: string[]) => void;
}

export function IngredientsScreen({
  recipe,
  onBack,
  onStartCooking,
}: IngredientsScreenProps) {
  const [missingIds, setMissingIds] = useState<Record<string, boolean>>({});

  const toggleMissing = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setMissingIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const missingNames = recipe.ingredients
      .filter((item) => missingIds[item.id])
      .map((item) => item.name);
    onStartCooking(missingNames);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← 다른 요리</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>재료 체크</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>{recipe.emoji}</Text>
          <Text style={styles.heroTitle}>{recipe.title}</Text>
          <Text style={styles.heroGuide}>
            없는 재료가 있으면 <Text style={styles.highlight}>“없어요”</Text>를 눌러줘.{'\n'}
            엄마가 대신 쓸 수 있는 재료를 알려줄게!
          </Text>
        </View>

        <View style={styles.list}>
          {recipe.ingredients.map((item) => {
            const isMissing = Boolean(missingIds[item.id]);
            return (
              <View
                key={item.id}
                style={[styles.itemCard, isMissing && styles.itemCardMissing]}
              >
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      {item.isEssential && (
                        <View style={styles.essentialBadge}>
                          <Text style={styles.essentialText}>필수</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.itemAmount}>
                      {item.amountSpoken}
                      {item.amountMetric ? ` (${item.amountMetric})` : ''}
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.missingBtn,
                      isMissing && styles.missingBtnActive,
                    ]}
                    onPress={() => toggleMissing(item.id)}
                  >
                    <Text
                      style={[
                        styles.missingBtnText,
                        isMissing && styles.missingBtnTextActive,
                      ]}
                    >
                      {isMissing ? '없어요 ✓' : '있어요'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {isMissing && (
                  <View style={styles.substituteBox}>
                    {item.substitutes.length > 0 ? (
                      item.substitutes.map((sub, idx) => (
                        <View key={idx} style={styles.substituteItem}>
                          <Text style={styles.subTitle}>💡 대체 추천: {sub.name}</Text>
                          <Text style={styles.subTip}>{sub.tip}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.subTip}>
                        {item.isEssential
                          ? '이 재료는 맛의 핵심이라 꼭 있는 게 좋아. 그래도 요리 시작하면 최대한 맞춰볼게!'
                          : '괜찮아! 이건 생략해도 충분히 맛있게 만들 수 있어.'}
                      </Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.startButton}
          activeOpacity={0.9}
          onPress={handleStart}
        >
          <Text style={styles.startButtonText}>엄마랑 요리 시작하기</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFBF5',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 84,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6E5D4F',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2B2118',
  },
  container: {
    paddingHorizontal: 20,
    paddingBottom: 110,
  },
  hero: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 22,
  },
  heroEmoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2B2118',
    marginBottom: 8,
  },
  heroGuide: {
    fontSize: 15,
    lineHeight: 22,
    color: '#6E5D4F',
    textAlign: 'center',
  },
  highlight: {
    color: '#D95D39',
    fontWeight: '700',
  },
  list: {
    gap: 12,
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0E4D7',
  },
  itemCardMissing: {
    borderColor: '#E89B82',
    backgroundColor: '#FFF8F5',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  itemInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  itemName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2B2118',
  },
  essentialBadge: {
    backgroundColor: '#FDECE6',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  essentialText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C84B28',
  },
  itemAmount: {
    fontSize: 14,
    color: '#6E5D4F',
  },
  missingBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F3ECE4',
  },
  missingBtnActive: {
    backgroundColor: '#D95D39',
  },
  missingBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5B4C3F',
  },
  missingBtnTextActive: {
    color: '#FFFFFF',
  },
  substituteBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3DDD4',
    gap: 8,
  },
  substituteItem: {
    gap: 3,
  },
  subTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#B94220',
  },
  subTip: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5B4C3F',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    backgroundColor: '#FFFBF5',
    borderTopWidth: 1,
    borderTopColor: '#F0E4D7',
  },
  startButton: {
    backgroundColor: '#D95D39',
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
