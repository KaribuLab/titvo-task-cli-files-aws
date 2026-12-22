/**
 * Verifica que las fábricas de repositorios DynamoDB apunten al emulador (MiniStack) sólo
 * cuando el stage es `local`, y usen el endpoint por defecto de AWS en cualquier otro stage
 * (staging, prod).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

const dynamoConstructor = vi.fn()

vi.mock('@aws-sdk/client-dynamodb', async (importOriginal) => {
  const original = await importOriginal<typeof import('@aws-sdk/client-dynamodb')>()
  class DynamoDBClientMock {
    constructor (config?: unknown) {
      dynamoConstructor(config)
    }
  }
  return { ...original, DynamoDBClient: DynamoDBClientMock }
})

const { createDynamoCliFilesRepository } = await import('../../src/infrastructure/cli-files/cli-files.dynamo')
const { createApiKeyRepository } = await import('../../src/infrastructure/api-key/api-key.dynamo')

const endpoint = 'http://ministack:4566'

describe('Fábricas de clientes DynamoDB por stage', () => {
  beforeEach(() => {
    dynamoConstructor.mockClear()
  })

  it('cli-files usa el endpoint de MiniStack en stage local', () => {
    createDynamoCliFilesRepository({ tableName: 't', awsStage: 'local', awsEndpoint: endpoint })
    expect(dynamoConstructor).toHaveBeenCalledWith({ endpoint })
  })

  it.each(['staging', 'prod'])('cli-files usa el endpoint de AWS en stage %s', (awsStage) => {
    createDynamoCliFilesRepository({ tableName: 't', awsStage, awsEndpoint: endpoint })
    expect(dynamoConstructor).toHaveBeenCalledWith(undefined)
  })

  it('api-key usa el endpoint de MiniStack en stage local', () => {
    createApiKeyRepository({ tableName: 't', awsStage: 'local', awsEndpoint: endpoint })
    expect(dynamoConstructor).toHaveBeenCalledWith({ endpoint })
  })

  it('api-key ya no reconoce el stage histórico localstack', () => {
    createApiKeyRepository({ tableName: 't', awsStage: 'localstack', awsEndpoint: endpoint })
    expect(dynamoConstructor).toHaveBeenCalledWith(undefined)
  })
})
