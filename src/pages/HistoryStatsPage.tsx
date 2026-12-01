import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Star, Trash2, ArrowRight } from 'lucide-react';
import type { PageId, RecommendationSession } from '../types.ts';

interface HistoryStatsPageProps {
  history: RecommendationSession[];
  onSelectSession: (session: RecommendationSession) => void;
  onRateSession: (sessionId: string, satisfaction: number, fitRating: number) => void;
  onDeleteSession: (sessionId: string) => void;
  onNavigate: (page: PageId) => void;
}

export function HistoryStatsPage({
  history,
  onSelectSession,
  onRateSession,
  onDeleteSession,
  onNavigate,
}: HistoryStatsPageProps) {
  const [compareTargetId, setCompareTargetId] = useState<string>('');
  const stats = useMemo(() => {
    const genreCounts = new Map<string, number>();
    const keywordCounts = new Map<string, number>();
    const bookGenreCounts = new Map<string, number>();

    for (const session of history) {
      for (const g of session.preferences.genres) {
        genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
      }
      for (const k of session.preferences.keywords) {
        keywordCounts.set(k, (keywordCounts.get(k) || 0) + 1);
      }
      for (const b of session.books) {
        for (const bg of b.genres) {
          bookGenreCounts.set(bg, (bookGenreCounts.get(bg) || 0) + 1);
        }
      }
    }

    const toChartData = (map: Map<string, number>, limit = 8) =>
      Array.from(map.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);

    return {
      genreData: toChartData(genreCounts),
      keywordData: toChartData(keywordCounts),
      bookFieldData: toChartData(bookGenreCounts),
    };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-12 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold text-[#3A2E26]">
          아직 저장된 추천 기록이 없습니다
        </h1>
        <p className="text-sm text-[#6E5D52]">
          추천 도서를 받으면 날짜별 기록과 선호 장르·키워드 분석 그래프가 실제 데이터를 바탕으로 자동 생성됩니다. (데이터가 부족할 때 임의의 통계를 생성하지 않습니다.)
        </p>
        <button
          type="button"
          onClick={() => onNavigate('genres')}
          className="rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
        >
          첫 맞춤 추천 받기
        </button>
      </div>
    );
  }

  const latestSession = history[0];
  const priorSessions = history.slice(1);
  const previousSession =
    priorSessions.find((s) => s.id === compareTargetId) || priorSessions[0] || null;

  return (
    <div className="space-y-12">
      <div className="border-b border-[#3A2E26]/12 pb-6 space-y-2">
        <p className="text-xs font-medium text-[#4A6352]">누적 데이터 기반 통계</p>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
          추천 기록 및 독서 취향 분석 통계
        </h1>
        <p className="text-sm text-[#6E5D52]">
          총 <span className="font-tabular font-semibold text-[#3A2E26]">{history.length}회</span>의 추천 기록을 바탕으로 실제 선택 및 추천 도서 데이터를 집계했습니다.
        </p>
      </div>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Preferred Genre Distribution */}
        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              선호 장르별 분포 그래프
            </h2>
            <p className="text-xs text-[#6E5D52]">추천 요청 시 사용자가 선택한 장르 빈도</p>
          </div>
          {stats.genreData.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#6E5D52]">집계할 장르 데이터가 없습니다.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.genreData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(58,46,38,0.08)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6E5D52' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6E5D52' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFDF9',
                      borderColor: 'rgba(58,46,38,0.15)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="선택 횟수" fill="#4A6352" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Interest Keyword Frequency */}
        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              관심 키워드 빈도 그래프
            </h2>
            <p className="text-xs text-[#6E5D52]">입력한 관심 키워드 누적 빈도</p>
          </div>
          {stats.keywordData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#3A2E26]/15 bg-[#FBF8F3] px-4 text-center text-xs text-[#6E5D52]">
              아직 입력된 관심 키워드가 충분하지 않아 그래프를 표시하지 않았습니다.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.keywordData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 20, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(58,46,38,0.08)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6E5D52' }} />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11, fill: '#3A2E26' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFDF9',
                      borderColor: 'rgba(58,46,38,0.15)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="등장 횟수" fill="#7D5E4A" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Recommended Book Field Stats (Chart + Table) */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              추천받은 도서 분야별 통계
            </h2>
            <p className="text-xs text-[#6E5D52]">실제로 추천받은 도서들이 속한 분야 비율</p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bookFieldData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(58,46,38,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6E5D52' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6E5D52' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: 'rgba(58,46,38,0.15)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="추천 도서 권수" fill="#59684B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#3A2E26]/12 text-[#6E5D52]">
                <th className="py-2.5 font-medium">도서 분야</th>
                <th className="py-2.5 text-right font-medium">추천 권수</th>
                <th className="py-2.5 text-right font-medium">비중</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const total = stats.bookFieldData.reduce((acc, d) => acc + d.count, 0) || 1;
                return stats.bookFieldData.map((row) => (
                  <tr key={row.name} className="border-b border-[#3A2E26]/8">
                    <td className="py-2.5 font-medium text-[#3A2E26]">{row.name}</td>
                    <td className="py-2.5 text-right font-tabular text-[#3A2E26]">
                      {row.count}권
                    </td>
                    <td className="py-2.5 text-right font-tabular text-[#4A6352]">
                      {Math.round((row.count / total) * 100)}%
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </section>

      {/* Previous vs Latest Taste Comparison Table */}
      <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              이전 취향과 최근 취향 비교표
            </h2>
            <p className="text-xs text-[#6E5D52]">
              새로운 취향 분석 결과({new Date(latestSession.createdAt).toLocaleDateString('ko-KR')})를 이전 기록과 나란히 비교합니다.
            </p>
          </div>

          {priorSessions.length > 1 && previousSession && (
            <label className="flex items-center gap-2 text-xs text-[#6E5D52]">
              <span>비교할 이전 기록:</span>
              <select
                value={previousSession.id}
                onChange={(e) => setCompareTargetId(e.target.value)}
                className="rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-2.5 py-1.5 text-xs font-medium text-[#3A2E26]"
              >
                {priorSessions.map((item, idx) => (
                  <option key={item.id} value={item.id}>
                    {idx === 0 ? '직전 기록 · ' : ''}
                    {new Date(item.createdAt).toLocaleDateString('ko-KR')} ({item.tasteType.typeName})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {!previousSession ? (
          <div className="rounded-xl border border-dashed border-[#3A2E26]/15 bg-[#FBF8F3] p-5 text-xs sm:text-sm text-[#6E5D52]">
            현재 추천 기록이 1건뿐이므로 이전 취향과 비교할 데이터가 충분하지 않습니다. 새로운 취향 분석을 진행하면 이전 결과와 비교할 수 있습니다.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#3A2E26]/12 text-[#6E5D52]">
                  <th className="py-3 pr-4 font-medium">비교 항목</th>
                  <th className="py-3 pr-4 font-medium">
                    이전 기록 ({new Date(previousSession.createdAt).toLocaleDateString('ko-KR')})
                  </th>
                  <th className="py-3 font-medium text-[#4A6352]">
                    최근 기록 ({new Date(latestSession.createdAt).toLocaleDateString('ko-KR')})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3A2E26]/8">
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">독서 취향 유형</td>
                  <td className="py-3 pr-4 font-semibold text-[#3A2E26]">
                    {previousSession.tasteType.typeName}
                  </td>
                  <td className="py-3 font-semibold text-[#4A6352]">
                    {latestSession.tasteType.typeName}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">선호 장르</td>
                  <td className="py-3 pr-4 text-[#3A2E26]">
                    {previousSession.preferences.genres.join(', ')}
                  </td>
                  <td className="py-3 text-[#3A2E26]">
                    {latestSession.preferences.genres.join(', ')}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">관심 키워드</td>
                  <td className="py-3 pr-4 text-[#3A2E26]">
                    {previousSession.preferences.keywords.join(', ') || '미입력'}
                  </td>
                  <td className="py-3 text-[#3A2E26]">
                    {latestSession.preferences.keywords.join(', ') || '미입력'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">유형 추천 장르 · 키워드</td>
                  <td className="py-3 pr-4 text-[#3A2E26]">
                    {previousSession.tasteType.recommendedGenres.join(', ')} /{' '}
                    {previousSession.tasteType.recommendedKeywords.join(', ')}
                  </td>
                  <td className="py-3 text-[#3A2E26]">
                    {latestSession.tasteType.recommendedGenres.join(', ')} /{' '}
                    {latestSession.tasteType.recommendedKeywords.join(', ')}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">독서 목적 · 분위기</td>
                  <td className="py-3 pr-4 text-[#3A2E26]">
                    {previousSession.tasteAnalysisSummary.purpose} / {previousSession.tasteAnalysisSummary.mood}
                  </td>
                  <td className="py-3 text-[#3A2E26]">
                    {latestSession.tasteAnalysisSummary.purpose} / {latestSession.tasteAnalysisSummary.mood}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-medium text-[#6E5D52]">만족도 / 적합도</td>
                  <td className="py-3 pr-4 font-tabular text-[#3A2E26]">
                    {previousSession.satisfaction ? `${previousSession.satisfaction}/5` : '미평가'} ·{' '}
                    {previousSession.fitRating ? `${previousSession.fitRating}/5` : '미평가'}
                  </td>
                  <td className="py-3 font-tabular text-[#3A2E26]">
                    {latestSession.satisfaction ? `${latestSession.satisfaction}/5` : '미평가'} ·{' '}
                    {latestSession.fitRating ? `${latestSession.fitRating}/5` : '미평가'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Chronological History Table */}
      <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 space-y-4">
        <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
          날짜별 추천 기록 목록
        </h2>

        <div className="space-y-4">
          {history.map((session) => {
            const dateStr = new Date(session.createdAt).toLocaleString('ko-KR', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            });
            return (
              <div
                key={session.id}
                className="rounded-xl border border-[#3A2E26]/12 bg-[#FBF8F3] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-tabular text-xs text-[#6E5D52]">{dateStr}</p>
                    <h3 className="mt-0.5 font-serif-display text-base font-bold text-[#3A2E26]">
                      {session.tasteType.typeName}
                    </h3>
                    <p className="mt-1 text-xs text-[#6E5D52]">
                      장르: {session.preferences.genres.join(', ')}
                      {session.preferences.keywords.length > 0 &&
                        ` · 키워드: ${session.preferences.keywords.join(', ')}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSession(session)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#4A6352] px-3 py-1.5 text-xs font-medium text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
                    >
                      결과 다시 보기
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label="기록 삭제"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3A2E26]/15 text-[#6E5D52] hover:bg-red-50 hover:text-red-800 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#3A2E26]/10 pt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#3A2E26]">
                    추천 도서:{' '}
                    {session.books
                      .map((b) => {
                        const br = session.bookRatings?.[b.id];
                        return br ? `《${b.title}》 (${br}/5)` : `《${b.title}》`;
                      })
                      .join(', ')}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 shrink-0 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-[#6E5D52] mr-1">만족도</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            onRateSession(session.id, n, session.fitRating || n)
                          }
                          aria-label={`만족도 ${n}점`}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              n <= (session.satisfaction || 0)
                                ? 'fill-[#947447] text-[#947447]'
                                : 'text-[#3A2E26]/20'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="text-[#6E5D52] mr-1">적합도</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            onRateSession(session.id, session.satisfaction || n, n)
                          }
                          aria-label={`적합도 ${n}점`}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              n <= (session.fitRating || 0)
                                ? 'fill-[#4A6352] text-[#4A6352]'
                                : 'text-[#3A2E26]/20'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
