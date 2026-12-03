import { Grid, Paragraph } from "@amsterdam/design-system-react";
import { useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { apiClient } from "@/api";
import TechnicalForm from "./TechnicalForm/TechnicalForm";
import { DEFAULT_CONTENT_SPAN } from "@/constants";
import type { CalculationResult } from "@/types/CalculationResult";
import {
  mapFormValues,
  mapPrefillResponse,
  type PrefillResponse,
} from "./TechnicalForm/mapFormValues";
import type { FormValues } from "./TechnicalForm/technicalFormSchema";
import { LoadingAdvice } from "@/components";

type Props = {
  address?: BAGPdokAddress;
  savedValues?: Partial<FormValues>;
  onNext: (
    results: CalculationResult[],
    formValues: Partial<FormValues>,
  ) => void;
};

export default function TechnicalDetails({
  address,
  savedValues,
  onNext,
}: Props) {
  const bagId = address?.adresseerbaarobject_id;

  const prefillQuery = useQuery<PrefillResponse, Error>({
    queryKey: ["calculation-inputs-prefill", bagId],
    queryFn: () =>
      apiClient.get<PrefillResponse>(`/calculation-inputs/prefill/${bagId}/`),
    enabled: !!bagId && !savedValues, // skip if user already navigated back
  });

  const prefillValues = useMemo(
    () =>
      prefillQuery.data ? mapPrefillResponse(prefillQuery.data) : undefined,
    [prefillQuery.data],
  );

  // The prefill total is the postcode average multiplied by the number of
  // homes, so dividing gives back the average per connection.
  const { gasverbruik_vve_totaal, aantal_woningen } = prefillQuery.data ?? {};
  const gasverbruikPerAansluiting =
    gasverbruik_vve_totaal != null && aantal_woningen
      ? gasverbruik_vve_totaal / aantal_woningen
      : undefined;

  const mutation = useMutation<CalculationResult[], Error, FormValues>({
    mutationFn: (data) =>
      apiClient.post(
        "/calculation-inputs/",
        mapFormValues({
          ...data,
          buurtcode: address?.buurtcode,
        }),
      ),
    onSuccess: (results, variables) => {
      onNext(results, { ...variables, buurtcode: address?.buurtcode });
    },
    onError: (error) => {
      console.error("Error submitting form:", error);
    },
  });

  if (prefillQuery.isLoading || mutation.isPending) {
    return <LoadingAdvice />;
  }
  return (
    <>
      <Grid className="no-padding-inline">
        <Grid.Cell span={DEFAULT_CONTENT_SPAN}>
          <Paragraph className="ams-mb-m">
            Op basis van <strong>{address?.weergavenaam}</strong> hebben wij
            alvast een aantal gebouwgegevens voor u ingevuld. Controleer deze
            gegevens en pas ze aan waar nodig. Klik op [i] bij de vraag voor
            meer uitleg.
          </Paragraph>
        </Grid.Cell>
      </Grid>
      <TechnicalForm
        mutation={mutation}
        savedValues={savedValues}
        prefillValues={prefillValues}
        gasverbruikPerAansluiting={gasverbruikPerAansluiting}
      />
    </>
  );
}
